import '../../../shared/ui.dart';
import '../domain/cart.dart';

class Cart extends ConsumerWidget {
  const Cart({super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final lines = ref.watch(basket);
    if (lines.isEmpty) return const Empty();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        for (final l in lines)
          Card(
            child: Padding(
              padding: const EdgeInsets.all(10),
              child: Row(
                children: [
                  SizedBox(
                    width: 88,
                    height: 115,
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(14),
                      child: Photo(l.p.image),
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          l.p.name,
                          style: Theme.of(context).textTheme.titleMedium,
                        ),
                        Text(l.v.label),
                        Text(S.money(l.v.price)),
                        Row(
                          children: [
                            IconButton(
                              onPressed: () => ref
                                  .read(basket.notifier)
                                  .change(l.p, l.v, -1),
                              icon: Icon(
                                l.n == 1 ? Icons.delete_outline : Icons.remove,
                              ),
                            ),
                            Text('${l.n}'),
                            IconButton(
                              onPressed: () {
                                if (!ref
                                    .read(basket.notifier)
                                    .change(l.p, l.v, 1))
                                  toast(context, S.limit);
                              },
                              icon: const Icon(Icons.add),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        const SizedBox(height: 24),
        Text(
          '${S.total} · ${S.money(ref.watch(subtotal))}',
          style: Theme.of(context).textTheme.titleLarge,
        ),
        const SizedBox(height: 18),
        FilledButton(
          onPressed: () => context.push('/checkout'),
          child: const Text(S.checkout),
        ),
        TextButton(
          onPressed: () => context.go('/'),
          child: const Text(S.continueShop),
        ),
      ],
    );
  }
}
