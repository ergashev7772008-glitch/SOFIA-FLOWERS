import 'dart:io';
import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../domain/product.dart';

typedef Json = Map<String, dynamic>;
const base = 'https://gullar-landing.vercel.app';
final apiProvider = Provider((ref) => Api());

class Api {
  final String origin;
  Api([this.origin = base]);
  Future<Json> call(String path, [Json? body]) async {
    final client = HttpClient()
      ..connectionTimeout = const Duration(seconds: 12);
    try {
      final req = await client.openUrl(
        body == null ? 'GET' : 'POST',
        Uri.parse('$origin/api/$path'),
      );
      req.followRedirects = false;
      if (body != null) {
        req.headers.contentType = ContentType.json;
        req.write(jsonEncode(body));
      }
      final res = await req.close().timeout(const Duration(seconds: 25));
      final value = await utf8.decoder
          .bind(res)
          .join()
          .timeout(const Duration(seconds: 15));
      if (res.statusCode == 400) throw const FormatException();
      if (res.statusCode < 200 || res.statusCode >= 300)
        throw HttpException(path);
      return jsonDecode(value) as Json;
    } finally {
      client.close(force: true);
    }
  }
}

typedef Catalog = ({
  List<Product> products,
  List<Json> options,
  List<String> districts,
  List<String> slots,
});
final catalog = FutureProvider<Catalog>((ref) async {
  final d = await ref.watch(apiProvider).call('products');
  final products = (d['catalog'] as List)
      .cast<Json>()
      .map(Product.fromJson)
      .where((p) => p.sizes.isNotEmpty)
      .map(
        (p) => p.discountPercent <= 0
            ? p
            : p.copyWith(
                sizes: [
                  for (final v in p.sizes)
                    v.copyWith(
                      originalPrice: v.price,
                      price: (v.price * (1 - p.discountPercent / 100)).round(),
                    ),
                ],
              ),
      )
      .toList();
  return (
    products: products,
    options: (d['deliveryOptions'] as List).cast<Json>(),
    districts: List<String>.from(d['districts']),
    slots: List<String>.from(d['deliverySlots']),
  );
});
