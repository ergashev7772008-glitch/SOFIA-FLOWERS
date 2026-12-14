import 'dart:convert';

import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../features/catalog/data/api.dart';
import '../core/strings.dart';

export 'package:material_ui/material_ui.dart';
export 'package:flutter_riverpod/flutter_riverpod.dart';
export 'package:go_router/go_router.dart';

export '../core/strings.dart';
export '../features/catalog/data/api.dart';

class Photo extends StatelessWidget {
  final String src;
  const Photo(this.src, {super.key});
  @override
  Widget build(BuildContext context) {
    Widget fallback() =>
        const Center(child: Icon(Icons.local_florist_outlined, size: 48));
    try {
      final ImageProvider image;
      if (src.startsWith('data:image/')) {
        image = MemoryImage(base64Decode(src.split(',').last));
      } else {
        final url = Uri.parse(base).resolve(src);
        if (url.scheme != 'https') return fallback();
        image = NetworkImage(url.toString());
      }
      return Image(
        image: image,
        fit: BoxFit.cover,
        width: double.infinity,
        height: double.infinity,
        errorBuilder: (_, _, _) => fallback(),
        frameBuilder: (c, child, frame, sync) =>
            frame == null ? const ColoredBox(color: Color(0xffF4E7E2)) : child,
      );
    } catch (_) {
      return fallback();
    }
  }
}

class Loaded extends ConsumerWidget {
  final Widget Function(Catalog) child;
  const Loaded(this.child, {super.key});
  @override
  Widget build(BuildContext context, WidgetRef ref) => ref
      .watch(catalog)
      .when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (_, _) => Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text(S.error),
              TextButton(
                onPressed: () => ref.invalidate(catalog),
                child: const Text(S.retry),
              ),
            ],
          ),
        ),
        data: (d) => d.products.isEmpty
            ? Center(
                child: TextButton(
                  onPressed: () => ref.invalidate(catalog),
                  child: const Text('${S.empty} · ${S.retry}'),
                ),
              )
            : child(d),
      );
}

class Empty extends StatelessWidget {
  const Empty({super.key});
  @override
  Widget build(BuildContext context) => Center(
    child: Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.local_florist_outlined, size: 56),
        const SizedBox(height: 16),
        const Text(S.empty),
        TextButton(
          onPressed: () => context.go('/'),
          child: const Text(S.continueShop),
        ),
      ],
    ),
  );
}

void toast(BuildContext c, String s) => ScaffoldMessenger.of(c)
  ..hideCurrentSnackBar()
  ..showSnackBar(SnackBar(content: Text(s)));
