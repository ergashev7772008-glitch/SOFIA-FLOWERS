import 'dart:io';
import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../catalog/data/api.dart';

final receipts = NotifierProvider<Receipts, List<Json>>(Receipts.new);

class Receipts extends Notifier<List<Json>> {
  File get file => File('${Directory.systemTemp.path}/sofia_receipts.json');
  @override
  List<Json> build() {
    try {
      return (jsonDecode(file.readAsStringSync()) as List).cast<Json>();
    } catch (_) {
      return [];
    }
  }

  void add(Json order) {
    state = [
      {
        for (final k in ['orderNumber', 'total', 'status', 'createdAt'])
          k: order[k],
      },
      ...state.take(49),
    ];
    try {
      file.writeAsStringSync(jsonEncode(state));
    } on FileSystemException {
      /* Keep receipt in memory. */
    }
  }
}
