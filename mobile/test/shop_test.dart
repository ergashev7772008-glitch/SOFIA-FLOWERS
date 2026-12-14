import 'package:flutter_test/flutter_test.dart';
import 'package:sofia_flowers/shared/ui.dart';

import 'package:sofia_flowers/main.dart';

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

class Fake extends Api {
  @override
  Future<Json> call(String path, [Json? body]) async => data;
}

void main() {
  testWidgets('Vitrina narxsiz, mahsulot va savat narx bilan', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.reset);
    await tester.pumpWidget(
      ProviderScope(
        overrides: [apiProvider.overrideWithValue(Fake())],
        child: const SofiaApp(),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text(S.name), findsOneWidget);
    expect(find.text(S.money(400000)), findsNothing);
    await tester.tap(find.byType(Photo).first);
    await tester.pumpAndSettle();
    expect(find.text(S.money(400000)), findsOneWidget);
    await tester.ensureVisible(find.text(S.add));
    await tester.pumpAndSettle();
    await tester.tap(find.text(S.add));
    await tester.pumpAndSettle();
    expect(find.text(S.checkout), findsOneWidget);
    await tester.tap(find.text(S.checkout));
    await tester.pumpAndSettle();
    expect(find.text(S.send), findsOneWidget);
  });
}
