import 'shared/ui.dart';
import 'core/router.dart';
import 'core/theme.dart';

void main() => runApp(const ProviderScope(child: SofiaApp()));

class SofiaApp extends StatelessWidget {
  const SofiaApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp.router(
    title: S.name,
    debugShowCheckedModeBanner: false,
    theme: AppTheme.light,
    routerConfig: router,
  );
}
