import '../../../shared/ui.dart';
import '../../cart/domain/cart.dart';
import '../domain/checkout.dart';
import '../data/receipts.dart';

class Orders extends ConsumerWidget {
  const Orders({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final list = ref.watch(receipts);
    if (list.isEmpty) return const Empty();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text(S.local),
        const SizedBox(height: 16),
        for (final o in list)
          Card(
            child: ListTile(
              leading: const Icon(Icons.receipt_long),
              title: Text('#${o['orderNumber']} · ${o['status']}'),
              subtitle: Text('${o['createdAt']}'.split('T').first),
              trailing: Text(S.money(o['total'])),
            ),
          ),
      ],
    );
  }
}

class CheckoutView extends ConsumerStatefulWidget {
  final Catalog data;
  const CheckoutView(this.data, {super.key});
  @override
  ConsumerState<CheckoutView> createState() => _CheckoutViewState();
}

class _CheckoutViewState extends ConsumerState<CheckoutView> {
  String name = '', phone = '', address = '';
  int option = 0, district = 0, slot = 0;
  Widget select(
    String label,
    List<String> values,
    int current,
    ValueChanged<int> update,
  ) => DropdownButtonFormField<int>(
    decoration: InputDecoration(labelText: label),
    isExpanded: true,
    initialValue: current,
    items: [
      for (int i = 0; i < values.length; i++)
        DropdownMenuItem(
          value: i,
          child: Text(values[i], overflow: TextOverflow.ellipsis),
        ),
    ],
    onChanged: (i) => setState(() => update(i!)),
  );
  @override
  Widget build(BuildContext context) {
    final d = widget.data;
    if (d.options.isEmpty ||
        d.districts.isEmpty ||
        d.slots.isEmpty ||
        ref.watch(basket).isEmpty)
      return const Empty();
    final method = d.options[option],
        cost = ref.watch(fee(method)),
        busy = ref.watch(checkout).isLoading;
    return PopScope(
      canPop: !busy,
      child: AbsorbPointer(
        absorbing: busy,
        child: ListView(
          padding: const EdgeInsets.all(18),
          children:
              [
                    const Text(S.guestInfo),
                    TextField(
                      decoration: const InputDecoration(labelText: S.customer),
                      onChanged: (v) => name = v,
                    ),
                    TextField(
                      decoration: const InputDecoration(labelText: S.phone),
                      keyboardType: TextInputType.phone,
                      onChanged: (v) => phone = v,
                    ),
                    select(
                      S.delivery,
                      [for (final o in d.options) o['title'] as String],
                      option,
                      (i) => option = i,
                    ),
                    if (method['id'] != 'pickup') ...[
                      select(
                        S.district,
                        d.districts,
                        district,
                        (i) => district = i,
                      ),
                      TextField(
                        key: const ValueKey('address'),
                        decoration: const InputDecoration(labelText: S.address),
                        onChanged: (v) => address = v,
                      ),
                    ],
                    select(S.time, d.slots, slot, (i) => slot = i),
                    const Text(S.cash),
                    Text('${S.delivery} · ${S.money(cost)}'),
                    Text(
                      '${S.total} · ${S.money(ref.watch(subtotal) + cost)}',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const Text(S.notice),
                    FilledButton(
                      onPressed: busy
                          ? null
                          : () async {
                              final error = await ref
                                  .read(checkout.notifier)
                                  .send(
                                    name,
                                    phone,
                                    address,
                                    d.districts[district],
                                    d.slots[slot],
                                    method,
                                  );
                              if (!context.mounted) return;
                              if (error == null) {
                                context.go('/orders');
                                toast(context, S.confirm);
                              } else {
                                toast(context, error);
                              }
                            },
                      child: busy
                          ? const CircularProgressIndicator()
                          : const Text(S.send),
                    ),
                  ]
                  .map(
                    (w) => Padding(
                      padding: const EdgeInsets.only(bottom: 16),
                      child: w,
                    ),
                  )
                  .toList(),
        ),
      ),
    );
  }
}
