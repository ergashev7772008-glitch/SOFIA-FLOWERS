import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../cart/domain/cart.dart';
import '../../catalog/data/api.dart';
import '../data/receipts.dart';
import '../../../core/strings.dart';

final checkout = NotifierProvider<Checkout, AsyncValue<void>>(Checkout.new);

class Checkout extends Notifier<AsyncValue<void>> {
  @override
  AsyncValue<void> build() => const AsyncData(null);
  Future<String?> send(
    String name,
    String phone,
    String address,
    String district,
    String slot,
    Json method,
  ) async {
    if (state.isLoading) return null;
    final lines = ref.read(basket);
    final digits = phone.replaceAll(RegExp(r'[\s()+-]'), '');
    final pickup = method['id'] == 'pickup';
    if (lines.isEmpty ||
        name.trim().length < 2 ||
        (!pickup && address.trim().length < 3) ||
        !RegExp(r'^(998)?[0-9]{9}$').hasMatch(digits))
      return S.invalid;
    state = const AsyncLoading();
    try {
      final response = await ref.read(apiProvider).call('orders', {
        'customerName': name.trim(),
        'customerPhone': '+998${digits.substring(digits.length - 9)}',
        'district': district,
        'deliverySlot': slot,
        'deliveryMethodId': method['id'],
        'address': pickup ? S.pickup : address.trim(),
        'paymentMethod': S.cash,
        'items': [
          for (final l in lines)
            {
              'productId': l.p.id,
              'quantity': l.n,
              'variantLabel': '${l.v.label} (${l.v.stemCount})',
              'unitPrice': l.v.price,
            },
        ],
      });
      final order = response['order'] as Json;
      if (order['orderNumber'] == null) throw StateError('orderNumber');
      ref.read(receipts.notifier).add(order);
      ref.read(basket.notifier).clear();
      return null;
    } on FormatException {
      return S.unavailable;
    } catch (_) {
      return S.failed;
    } finally {
      state = const AsyncData(null);
    }
  }
}
