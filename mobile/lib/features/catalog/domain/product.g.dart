// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'product.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

_Product _$ProductFromJson(Map<String, dynamic> json) => _Product(
  id: json['id'] as String,
  name: json['name'] as String,
  category: json['category'] as String,
  image: json['image'] as String,
  description: json['description'] as String? ?? '',
  deliveryTime: json['deliveryTime'] as String? ?? '',
  discountPercent: (json['discountPercent'] as num?)?.toInt() ?? 0,
  sizes: (json['sizes'] as List<dynamic>)
      .map((e) => Variant.fromJson(e as Map<String, dynamic>))
      .toList(),
);

Map<String, dynamic> _$ProductToJson(_Product instance) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'category': instance.category,
  'image': instance.image,
  'description': instance.description,
  'deliveryTime': instance.deliveryTime,
  'discountPercent': instance.discountPercent,
  'sizes': instance.sizes,
};

_Variant _$VariantFromJson(Map<String, dynamic> json) => _Variant(
  label: json['label'] as String,
  stemCount: json['stemCount'] as String,
  price: (json['price'] as num).toInt(),
  originalPrice: (json['originalPrice'] as num?)?.toInt(),
);

Map<String, dynamic> _$VariantToJson(_Variant instance) => <String, dynamic>{
  'label': instance.label,
  'stemCount': instance.stemCount,
  'price': instance.price,
  'originalPrice': instance.originalPrice,
};
