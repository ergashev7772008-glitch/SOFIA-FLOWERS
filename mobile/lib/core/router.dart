import '../shared/ui.dart';
import '../features/catalog/presentation/store.dart';
import '../features/cart/domain/cart.dart';
import '../features/cart/presentation/cart.dart';
import '../features/orders/presentation/orders.dart';
import '../features/profile/presentation/account.dart';

const paths = ['/', '/cart', '/orders', '/profile'];
const titles = [S.shop, S.cart, S.orders, S.profile];
final router = GoRouter(
  routes: [
    ShellRoute(
      builder: (context, state, child) =>
          Shell(paths.indexOf(state.uri.path), child),
      routes: [
        GoRoute(path: '/', builder: (_, _) => Loaded((_) => const Store())),
        GoRoute(path: '/cart', builder: (_, _) => const Cart()),
        GoRoute(path: '/orders', builder: (_, _) => const Orders()),
        GoRoute(path: '/profile', builder: (_, _) => const Account()),
      ],
    ),
    GoRoute(
      path: '/checkout',
      builder: (_, _) => Scaffold(
        appBar: AppBar(title: const Text(S.checkout)),
        body: SafeArea(child: Loaded((data) => CheckoutView(data))),
      ),
    ),
    GoRoute(
      path: '/p/:id',
      builder: (_, s) => Scaffold(
        appBar: AppBar(title: const Text(S.name)),
        body: SafeArea(
          child: Loaded((d) {
            final p = d.products
                .where((p) => p.id == s.pathParameters['id'])
                .firstOrNull;
            return p == null ? const Empty() : Detail(p);
          }),
        ),
      ),
    ),
  ],
);

class Shell extends ConsumerWidget {
  final int index;
  final Widget child;
  const Shell(this.index, this.child, {super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final count = ref.watch(basket).fold<int>(0, (a, l) => a + l.n);
    return Scaffold(
      appBar: index <= 0 ? null : AppBar(title: Text(titles[index])),
      body: SafeArea(child: child),
      bottomNavigationBar: NavigationBar(
        selectedIndex: index < 0 ? 0 : index,
        onDestinationSelected: (i) => context.go(paths[i]),
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.local_florist_outlined),
            label: S.shop,
          ),
          NavigationDestination(
            icon: Badge.count(
              count: count,
              isLabelVisible: count > 0,
              child: const Icon(Icons.shopping_bag_outlined),
            ),
            label: S.cart,
          ),
          const NavigationDestination(
            icon: Icon(Icons.receipt_long_outlined),
            label: S.orders,
          ),
          const NavigationDestination(
            icon: Icon(Icons.person_outline),
            label: S.profile,
          ),
        ],
      ),
    );
  }
}
