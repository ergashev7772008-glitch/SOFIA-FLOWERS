import '../../../shared/ui.dart';
import '../../cart/domain/cart.dart';
import '../domain/product.dart';

class Store extends ConsumerStatefulWidget {
  const Store({super.key});
  @override
  ConsumerState<Store> createState() => _StoreState();
}

class _StoreState extends ConsumerState<Store> {
  int section = 0;
  String query = '';
  @override
  Widget build(BuildContext context) => RefreshIndicator(
    onRefresh: () =>
        ref.refresh(catalog.future).then<void>((_) {}, onError: (_) {}),
    child: CustomScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: [
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  S.subtitle,
                  style: TextStyle(letterSpacing: 2, fontSize: 11),
                ),
                const SizedBox(height: 8),
                const Text(
                  S.name,
                  style: TextStyle(
                    fontFamily: 'serif',
                    fontSize: 32,
                    letterSpacing: 1,
                  ),
                ),
                const SizedBox(height: 16),
                TextField(
                  onChanged: (v) => setState(() => query = v),
                  decoration: InputDecoration(
                    hintText: S.search,
                    prefixIcon: const Icon(Icons.search),
                    filled: true,
                    fillColor: Colors.white,
                    border: OutlineInputBorder(
                      borderRadius: BorderRadius.circular(32),
                      borderSide: BorderSide.none,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: [
                      for (int i = 0; i < 3; i++)
                        Padding(
                          padding: const EdgeInsets.only(right: 8),
                          child: ChoiceChip(
                            showCheckmark: false,
                            label: Text(S.categories[i]),
                            selected: i == section,
                            onSelected: (_) => setState(() => section = i),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        SliverPadding(padding: const EdgeInsets.all(14), sliver: _grid()),
      ],
    ),
  );
  Widget _grid() {
    final items = ref.watch(visible((section, query)));
    if (items.isEmpty)
      return const SliverToBoxAdapter(child: Center(child: Text(S.noResults)));
    return SliverGrid.builder(
      gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
        maxCrossAxisExtent: 280,
        childAspectRatio: .78,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
      ),
      itemCount: items.length,
      itemBuilder: (c, i) {
        final p = items[i];
        return Semantics(
          label: p.name,
          button: true,
          child: GestureDetector(
            onTap: () => context.push('/p/${Uri.encodeComponent(p.id)}'),
            child: ClipRRect(
              borderRadius: BorderRadius.circular(22),
              child: Hero(tag: p.id, child: Photo(p.image)),
            ),
          ),
        );
      },
    );
  }
}

class Detail extends ConsumerStatefulWidget {
  final Product product;
  const Detail(this.product, {super.key});
  @override
  ConsumerState<Detail> createState() => _DetailState();
}

class _DetailState extends ConsumerState<Detail> {
  int index = 0;
  @override
  Widget build(BuildContext context) {
    final p = widget.product, v = p.sizes[index];
    return ListView(
      padding: const EdgeInsets.all(18),
      children: [
        AspectRatio(
          aspectRatio: 1,
          child: Hero(
            tag: p.id,
            child: ClipRRect(
              borderRadius: BorderRadius.circular(28),
              child: Photo(p.image),
            ),
          ),
        ),
        const SizedBox(height: 20),
        Text(p.name, style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 10),
        Text(p.description),
        const SizedBox(height: 12),
        Text(p.deliveryTime),
        for (int i = 0; i < p.sizes.length; i++)
          ChoiceChip(
            label: Text('${p.sizes[i].label} · ${p.sizes[i].stemCount}'),
            selected: i == index,
            onSelected: (_) => setState(() => index = i),
          ),
        const SizedBox(height: 16),
        if (v.originalPrice != null)
          Text(
            S.money(v.originalPrice!),
            style: const TextStyle(decoration: TextDecoration.lineThrough),
          ),
        Text(
          S.money(v.price),
          style: Theme.of(context).textTheme.headlineSmall,
        ),
        const SizedBox(height: 14),
        FilledButton.icon(
          onPressed: () {
            if (ref.read(basket.notifier).change(p, v, 1)) {
              context.go('/cart');
            } else {
              toast(context, S.limit);
            }
          },
          icon: const Icon(Icons.shopping_bag_outlined),
          label: const Text(S.add),
        ),
      ],
    );
  }
}
