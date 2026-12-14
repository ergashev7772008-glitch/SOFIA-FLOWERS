import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:sofia_flowers/shared/ui.dart';
import 'package:sofia_flowers/features/cart/domain/cart.dart';
import 'package:sofia_flowers/features/orders/domain/checkout.dart';
import 'package:sofia_flowers/features/orders/data/receipts.dart';

final data = {
  'catalog': [
    {
      'id': 'rose',
      'name': 'Atirgul',
      'category': 'Buketlar',
      'image': '',
      'discountPercent': 20,
      'sizes': [
        {'price': 500000, 'label': 'M', 'stemCount': '11'},
      ],
    },
  ],
  'deliveryOptions': [
    {'id': 'standard-center', 'title': 'Kuryer', 'price': 25000},
  ],
  'districts': ['Toshkent'],
  'deliverySlots': ['Bugun'],
};

void main() {
  test(
    'Katalog, chegirma, yetkazish, validatsiya va server tasdig‘i',
    () async {
      final dir = await Directory.systemTemp.createTemp();
      final server = await HttpServer.bind(InternetAddress.loopbackIPv4, 0);
      final c = ProviderContainer(
        overrides: [
          apiProvider.overrideWithValue(Api('http://127.0.0.1:${server.port}')),
        ],
      );
      addTearDown(() async {
        c.dispose();
        await server.close(force: true);
        await dir.delete(recursive: true);
      });
      Json? received;
      server.listen((req) async {
        req.response.headers.contentType = ContentType.json;
        if (req.method == 'GET') {
          req.response.write(jsonEncode(data));
        } else {
          received = jsonDecode(await utf8.decoder.bind(req).join());
          req.response.statusCode = 201;
          req.response.write(
            jsonEncode({
              'order': {'orderNumber': 42, 'total': 800000, 'status': 'Ok'},
            }),
          );
        }
        await req.response.close();
      });
      final d = await c.read(catalog.future);
      final p = d.products.single;
      final v = p.sizes.single;
      expect(v.price, 400000);
      final b = c.read(basket.notifier);
      b.change(p, v, 1);
      expect(c.read(fee(d.options.single)), 25000);
      b.change(p, v, 1);
      expect(c.read(fee(d.options.single)), 0);
      expect(b.change(p, v, 49), false);
      final action = c.read(checkout.notifier);
      expect(
        await action.send('', '1', '', '', '', d.options.single),
        S.invalid,
      );
      expect(received, isNull);
      await IOOverrides.runZoned(() async {
        expect(
          await action.send(
            'Test',
            '901234567',
            'Test',
            'Toshkent',
            'Bugun',
            d.options.single,
          ),
          isNull,
        );
        expect(c.read(receipts).first['orderNumber'], 42);
      }, getSystemTempDirectory: () => dir);
      expect(received!['items'][0]['variantLabel'], 'M (11)');
      expect(received!['items'][0]['quantity'], 2);
      expect(c.read(basket), isEmpty);
    },
  );
}
