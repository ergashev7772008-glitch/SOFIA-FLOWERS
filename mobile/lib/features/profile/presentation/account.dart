import '../../../shared/ui.dart';
import '../../auth/data/auth.dart';

class Account extends ConsumerWidget {
  const Account({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    const wait = Center(child: CircularProgressIndicator());
    return ref
        .watch(cloud)
        .when(
          loading: () => wait,
          error: (_, _) => Center(
            child: TextButton(
              onPressed: () => ref.invalidate(cloud),
              child: const Text(S.retry),
            ),
          ),
          data: (ready) => !ready
              ? ListView(
                  padding: const EdgeInsets.all(24),
                  children: [
                    const Icon(Icons.person_outline, size: 52),
                    const Center(child: Text(S.guest)),
                    const SizedBox(height: 24),
                    const Text(S.guestInfo),
                    const Divider(height: 40),
                    ListTile(
                      leading: const Icon(Icons.receipt_long_outlined),
                      title: const Text(S.orders),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => context.go('/orders'),
                    ),
                    ListTile(
                      leading: const Icon(Icons.shopping_bag_outlined),
                      title: const Text(S.cart),
                      trailing: const Icon(Icons.chevron_right),
                      onTap: () => context.go('/cart'),
                    ),
                  ],
                )
              : ref
                    .watch(user)
                    .when(
                      loading: () => wait,
                      error: (_, _) => const Center(child: Text(S.error)),
                      data: (u) => _Form(u?.uid),
                    ),
        );
  }
}

class _Form extends ConsumerStatefulWidget {
  final String? uid;
  const _Form(this.uid);
  @override
  ConsumerState<_Form> createState() => _FormState();
}

class _FormState extends ConsumerState<_Form> {
  String mail = '', password = '', phone = '', code = '', name = '';
  @override
  Widget build(BuildContext context) {
    final action = ref.watch(auth),
        a = ref.read(auth.notifier),
        uid = widget.uid;
    return ListView(
      padding: const EdgeInsets.all(20),
      children:
          [
                if (action.hasError) const Text(S.accountError),
                if (action.isLoading)
                  const LinearProgressIndicator()
                else if (uid != null) ...[
                  Text(
                    ref
                        .watch(profile(uid))
                        .when(
                          data: (s) => s,
                          loading: () => '',
                          error: (_, _) => S.error,
                        ),
                  ),
                  TextField(
                    decoration: const InputDecoration(labelText: S.display),
                    onChanged: (v) => name = v,
                  ),
                  FilledButton(
                    onPressed: () => a.save(name),
                    child: const Text(S.save),
                  ),
                  OutlinedButton(
                    onPressed: a.notify,
                    child: const Text(S.alert),
                  ),
                  TextButton(onPressed: a.logout, child: const Text(S.logout)),
                ] else ...[
                  TextField(
                    decoration: const InputDecoration(labelText: S.email),
                    onChanged: (v) => mail = v,
                  ),
                  TextField(
                    decoration: const InputDecoration(labelText: S.password),
                    obscureText: true,
                    onChanged: (v) => password = v,
                  ),
                  FilledButton(
                    onPressed: () => a.email(mail, password, false),
                    child: const Text(S.login),
                  ),
                  TextButton(
                    onPressed: () => a.email(mail, password, true),
                    child: const Text(S.signup),
                  ),
                  TextField(
                    decoration: const InputDecoration(labelText: S.phone),
                    onChanged: (v) => phone = v,
                  ),
                  OutlinedButton(
                    onPressed: () => a.sms(phone),
                    child: const Text(S.smsSend),
                  ),
                  if (action.value != null) ...[
                    TextField(
                      decoration: const InputDecoration(labelText: S.sms),
                      onChanged: (v) => code = v,
                    ),
                    FilledButton(
                      onPressed: () => a.verify(action.value!, code),
                      child: const Text(S.verify),
                    ),
                  ],
                ],
              ]
              .map(
                (w) => Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: w,
                ),
              )
              .toList(),
    );
  }
}
