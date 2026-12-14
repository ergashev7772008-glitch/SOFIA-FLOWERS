import 'package:freezed_annotation/freezed_annotation.dart';
part 'product.freezed.dart';
part 'product.g.dart';

@freezed
abstract class Product with _$Product {
  const factory Product({
    required String id,
    required String name,
    required String category,
    required String image,
    @Default('') String description,
    @Default('') String deliveryTime,
    @Default(0) int discountPercent,
    required List<Variant> sizes,
  }) = _Product;
  factory Product.fromJson(Map<String, dynamic> json) =>
      _$ProductFromJson(json);
}

@freezed
abstract class Variant with _$Variant {
  const factory Variant({
    required String label,
    required String stemCount,
    required int price,
    int? originalPrice,
  }) = _Variant;
  factory Variant.fromJson(Map<String, dynamic> json) =>
      _$VariantFromJson(json);
}
