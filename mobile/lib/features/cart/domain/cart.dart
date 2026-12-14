import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../catalog/domain/product.dart';
import '../../catalog/data/api.dart';
import '../../../core/strings.dart';

typedef Line = ({Product p, Variant v, int n});
final basket = NotifierProvider<Basket, List<Line>>(Basket.new);

class Basket extends Notifier<List<Line>> {
  @override
  List<Line> build() => [];
  void clear() => state = [];
  bool change(Product p, Variant v, int delta) {
    final found = state
        .where(
          (l) =>
              l.p.id == p.id &&
              l.v.label == v.label &&
              l.v.stemCount == v.stemCount,
        )
        .firstOrNull;
    final n = (found?.n ?? 0) + delta;
    if (n > 50) return false;
    state = [
      for (final l in state)
        if (l != found) l else if (n > 0) (p: p, v: v, n: n),
      if (found == null && n > 0) (p: p, v: v, n: n),
    ];
    return true;
  }
}

final subtotal = Provider(
  (ref) => ref.watch(basket).fold<int>(0, (sum, l) => sum + l.n * l.v.price),
);
final fee = Provider.family<int, Json>(
  (ref, opt) => opt['id'] == 'standard-center' && ref.watch(subtotal) >= 600000
      ? 0
      : opt['price'] as int,
);
final visible = Provider.family<List<Product>, (int, String)>((ref, filter) {
  final all = ref.watch(catalog).value?.products ?? [];
  return all
      .where(
        (p) =>
            p.name.toLowerCase().contains(filter.$2.trim().toLowerCase()) &&
            (switch (filter.$1) {
              1 =>
                p.sizes.any((v) => (v.originalPrice ?? 0) > v.price) ||
                    p.category == S.categories[1],
              2 => p.category == S.categories[2],
              _ => p.category != S.categories[2],
            }),
      )
      .toList();
});
