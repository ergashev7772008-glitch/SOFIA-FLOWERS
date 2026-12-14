import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_storage/firebase_storage.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../firebase_options.dart';

final cloud = FutureProvider<bool>((ref) async {
  final FirebaseOptions? options = DefaultFirebaseOptions.currentPlatform;
  if (options == null) return false;
  await Firebase.initializeApp(options: options);
  return true;
});
final user = StreamProvider((ref) => FirebaseAuth.instance.authStateChanges());
final profile = StreamProvider.family<String, String>(
  (ref, uid) => FirebaseFirestore.instance
      .collection('users')
      .doc(uid)
      .snapshots()
      .map((doc) => doc.data()?['name'] as String? ?? ''),
);
final avatar = FutureProvider.family<String?, String>((ref, uid) async {
  try {
    return await FirebaseStorage.instance
        .ref('avatars/$uid.jpg')
        .getDownloadURL();
  } on FirebaseException catch (e) {
    if (e.code == 'object-not-found') return null;
    rethrow;
  }
});
final auth = NotifierProvider<Auth, AsyncValue<String?>>(Auth.new);

class Auth extends Notifier<AsyncValue<String?>> {
  @override
  AsyncValue<String?> build() => const AsyncData(null);
  FirebaseAuth get client => FirebaseAuth.instance;
  Future<void> run(Future<dynamic> Function() fn) async {
    if (state.isLoading) return;
    state = const AsyncLoading();
    state = await AsyncValue.guard(() async {
      await fn();
      return null;
    });
  }

  Future<void> email(String mail, String password, bool create) => run(
    () => create
        ? client.createUserWithEmailAndPassword(
            email: mail.trim(),
            password: password,
          )
        : client.signInWithEmailAndPassword(
            email: mail.trim(),
            password: password,
          ),
  );
  String? registration;
  Future<void> logout() => run(() async {
    final uid = client.currentUser!.uid;
    try {
      final token = registration;
      if (token != null) {
        await FirebaseFirestore.instance
            .doc('users/$uid/devices/$token')
            .delete();
        await FirebaseMessaging.instance.unregister();
        registration = null;
      }
    } finally {
      await client.signOut();
    }
  });
  Future<void> save(String name) => run(
    () => FirebaseFirestore.instance
        .doc('users/${client.currentUser!.uid}')
        .set({'name': name.trim()}),
  );
  Future<void> notify() => run(() async {
    final uid = client.currentUser!.uid;
    await FirebaseMessaging.instance.requestPermission();
    final fcm = FirebaseMessaging.instance;
    final token = await Future.wait<dynamic>([
      fcm.onRegistered.first.timeout(const Duration(seconds: 20)),
      fcm.register(),
    ]).then((v) => v.first as String);
    registration = token;
    await FirebaseFirestore.instance.doc('users/$uid/devices/$token').set({
      'token': token,
    });
  });
  Future<void> sms(String phone) async {
    state = const AsyncLoading();
    try {
      await client.verifyPhoneNumber(
        phoneNumber: phone.trim(),
        verificationCompleted: (c) async {
          state = await AsyncValue.guard(() async {
            await client.signInWithCredential(c);
            return null;
          });
        },
        verificationFailed: (e) => state = AsyncError(e, StackTrace.current),
        codeSent: (id, _) => state = AsyncData(id),
        codeAutoRetrievalTimeout: (_) {},
      );
    } catch (e, s) {
      state = AsyncError(e, s);
    }
  }

  Future<void> verify(String id, String code) => run(
    () => client.signInWithCredential(
      PhoneAuthProvider.credential(verificationId: id, smsCode: code.trim()),
    ),
  );
}
