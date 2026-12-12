import React, {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import * as yup from 'yup';
import toast from 'react-hot-toast';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/admin/components/ui/button';
import {
  useUpdateProductMutation,
  useGetProductQuery,
} from '@/admin/features/product/productApiSlice';
import { useGetCategoriesQuery } from '@/admin/features/category/categoryApiSlice';
import useImageUpload from '@/admin/hooks/useImageUpload';
import { useSelector } from 'react-redux';
import {
  ProductFormHeader,
  ProductCoverImageSection,
  ProductImagesSection,
  ProductNameSection,
  ProductCategorySection,
  ProductSizeVariantSection,
  ProductVariantSection,
  ProductDescriptionSection,
  ProductShippingSection,
  ProductPricingSection,
  ProductAttributeGroupSection,
  ProductVariantCombinationSection,
  ProductBookSection,
  ProductFormActions,
} from '@/admin/pages/products/components/sections';

const productSchema = yup.object().shape({
  name_en: yup
    .string()
    .required('English product name is required')
    .min(2, 'Product name must be at least 2 characters')
    .max(200, 'Product name must be less than 200 characters')
    .trim(),
  name_bn: yup
    .string()
    .max(200, 'Product name must be less than 200 characters')
    .trim()
    .optional(),
  description: yup
    .object({
      summary: yup
        .string()
        .max(2000, 'Description must be less than 2000 characters')
        .trim()
        .optional(),
      blocks: yup.array().optional(),
    })
    .optional(),
  price: yup
    .number()
    .typeError('Price must be a number')
    .required('Price is required')
    .positive('Price must be greater than 0'),
  discountPrice: yup
    .number()
    .nullable()
    .transform((value, originalValue) => (originalValue === '' ? null : value))
    .typeError('Discount price must be a number')
    .positive('Discount price must be greater than 0')
    .test(
      'less-than-price',
      'Discount price must be less than regular price',
      function (value) {
        const { price } = this.parent;
        if (!value || !price) return true;
        return value < price;
      },
    ),
  stock: yup
    .number()
    .nullable()
    .transform((value, originalValue) => (originalValue === '' ? null : value))
    .typeError('Stock must be a number')
    .min(0, 'Stock cannot be negative')
    .integer('Stock must be a whole number'),
  weight: yup
    .number()
    .nullable()
    .transform((v, o) => (o === '' ? null : v))
    .min(0),
  length: yup
    .number()
    .nullable()
    .transform((v, o) => (o === '' ? null : v))
    .min(0),
  breadth: yup
    .number()
    .nullable()
    .transform((v, o) => (o === '' ? null : v))
    .min(0),
  width: yup
    .number()
    .nullable()
    .transform((v, o) => (o === '' ? null : v))
    .min(0),
});

export default function ProductEditPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);

  const { data: product, isLoading: isLoadingProduct } = useGetProductQuery(
    parseInt(id, 10),
    { skip: !id },
  );
  const { data: categories = [] } = useGetCategoriesQuery({
    companyId: user?.companyId,
  });

  const [categoryOption, setCategoryOption] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [imageFiles, setImageFiles] = useState([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [sizes, setSizes] = useState([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [isAddingSize, setIsAddingSize] = useState(false);
  const [newSizeValue, setNewSizeValue] = useState('');
  const [variants, setVariants] = useState([]);
  const [attributeGroups, setAttributeGroups] = useState([]);
  const [variantCombinations, setVariantCombinations] = useState([]);
  const [isAddingVariant, setIsAddingVariant] = useState(false);
  const [newVariantName, setNewVariantName] = useState('');
  const [newVariantColor, setNewVariantColor] = useState('#6366f1');
  const [bookMeta, setBookMeta] = useState({ isBook: false });
  const [productType, setProductType] = useState('physical');
  const [samplePdfUrl, setSamplePdfUrl] = useState('');
  const [ebookUrl, setEbookUrl] = useState('');
  const initializedRef = useRef(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { errors, isValid, isDirty },
  } = useForm({
    resolver: yupResolver(productSchema),
    mode: 'onChange',
    defaultValues: {
      description: {
        summary: '',
        blocks: [],
      },
    },
  });

  const [updateProduct, { isLoading: isUpdating }] = useUpdateProductMutation();
  const { uploadImage, isUploading } = useImageUpload();

  const categoryOptions = useMemo(
    () => categories.map(cat => ({ label: cat.name, value: cat.id })),
    [categories],
  );

  const watchedName = watch('name_en');

  // Pre-fill form and state from product (same structure as create)
  useEffect(() => {
    if (!product || initializedRef.current) return;
    initializedRef.current = true;
    setValue('name_en', product.name_en || product.name || '');
    setValue('name_bn', product.name_bn || '');
    setValue('price', product.price ?? '');
    if (product.bookMeta) setBookMeta(product.bookMeta);
    if (product.productType) setProductType(product.productType);
    if (product.samplePdfUrl) setSamplePdfUrl(product.samplePdfUrl);
    if (product.ebookUrl) setEbookUrl(product.ebookUrl);
    setValue('discountPrice', product.discountPrice ?? '');

    setValue('description_en', {
      summary: product.description_en?.summary || '',
      blocks: Array.isArray(product.description_en?.blocks)
        ? product.description_en.blocks
        : [],
    });
    setValue('description_bn', {
      summary: product.description_bn?.summary || '',
      blocks: Array.isArray(product.description_bn?.blocks)
        ? product.description_bn.blocks
        : [],
    });
    setValue('stock', product.stock ?? 0);
    setValue('weight', product.weight ?? '');
    setValue('length', product.length ?? '');
    setValue('breadth', product.breadth ?? '');
    setValue('width', product.width ?? '');

    if (product.thumbnail) setThumbnailUrl(product.thumbnail);
    if (product.images?.length) {
      setImageFiles(
        product.images.map(img => ({
          url: img.url,
          alt: img.alt || '',
          isPrimary: !!img.isPrimary,
          file: null,
        })),
      );
    }

    if (product.category || product.categoryId) {
      const catId = product.category?.id ?? product.categoryId;
      const found = categories.find(c => c.id === catId);
      if (found) setCategoryOption({ label: found.name, value: found.id });
    }

    if (product.sizes?.length) {
      const defaultSizes = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const sizeList = [
        ...new Set([...defaultSizes, ...product.sizes.map(String)]),
      ];
      setSizes(sizeList);
      setSelectedSizes(product.sizes.map(String));
    }

    if (product.variants?.length) {
      setVariants(
        product.variants.map((v, i) => ({
          name: typeof v === 'object' ? v.name : String(v),
          color: typeof v === 'object' ? v.color || '#6366f1' : '#6366f1',
          id: v.id ?? Date.now() + i,
        })),
      );
    }
    if (product.variantAttributes?.length) {
      setAttributeGroups(
        product.variantAttributes.map((a, i) => ({
          id: Date.now() + i,
          name: a.name,
          values: a.values || [],
        })),
      );
    }

    if (product.variants?.length && product.variants[0]?.attributes) {
      setVariantCombinations(
        product.variants.map((v, i) => ({
          id: `variant-${Date.now()}-${i}`,
          attributes: v.attributes || {},
          price: v.price ?? product.price ?? 0,
          stock: v.stock ?? 0,
          sku: v.sku || '',
        })),
      );
    }
  }, [product, categories, setValue]);

  const handleAddVariant = useCallback(() => {
    if (newVariantName.trim()) {
      setVariants(prev => [
        ...prev,
        { name: newVariantName.trim(), color: newVariantColor, id: Date.now() },
      ]);
      setNewVariantName('');
      setNewVariantColor('#6366f1');
      setIsAddingVariant(false);
    }
  }, [newVariantName, newVariantColor]);

  const removeVariant = useCallback(id => {
    setVariants(prev => prev.filter(v => v.id !== id));
  }, []);

  const updateVariant = useCallback((id, field, value) => {
    setVariants(prev =>
      prev.map(v => (v.id === id ? { ...v, [field]: value } : v)),
    );
  }, []);

  const removeImage = useCallback(index => {
    setImageFiles(prev => prev.filter((_, i) => i !== index));
  }, []);

  const onSubmit = useCallback(
    async (data, options = {}) => {
      const asDraft = options.asDraft ?? false;
      if (!product) return;
      try {
        let finalThumbnailUrl = null;
        if (thumbnailFile) {
          finalThumbnailUrl = await uploadImage(thumbnailFile);
          if (!finalThumbnailUrl) {
            toast.error(t('productForm.failedUploadThumbnail'));
            return;
          }
        } else if (thumbnailUrl?.trim()) {
          finalThumbnailUrl = thumbnailUrl.trim();
        } else if (product.thumbnail) {
          finalThumbnailUrl = product.thumbnail;
        }

        const uploadedImages = [];
        for (let i = 0; i < imageFiles.length; i++) {
          const img = imageFiles[i];
          if (img.file) {
            const url = await uploadImage(img.file);
            if (url)
              uploadedImages.push({
                url,
                alt: img.alt || `Product image ${i + 1}`,
                isPrimary: !!img.isPrimary,
              });
          } else if (img.url) {
            uploadedImages.push({
              url: img.url,
              alt: img.alt || `Product image ${i + 1}`,
              isPrimary: !!img.isPrimary,
            });
          }
        }
        if (
          uploadedImages.length > 0 &&
          !uploadedImages.some(img => img.isPrimary)
        ) {
          uploadedImages[0].isPrimary = true;
        }

        const payload = {
          name_en: data.name_en.trim(),
          name_bn: data.name_bn?.trim() || undefined,
          price: parseFloat(data.price) || 0,
          discountPrice: data.discountPrice
            ? parseFloat(data.discountPrice)
            : null,
          description_en: {
            summary: (data.description_en?.summary || '').trim(),
            blocks: data.description_en?.blocks || [],
          },
          description_bn: {
            summary: (data.description_bn?.summary || '').trim(),
            blocks: data.description_bn?.blocks || [],
          },
          images: uploadedImages,
          thumbnail: finalThumbnailUrl || null,
          categoryId: categoryOption?.value || null,
          status: asDraft ? 'draft' : 'published',
          stock: data.stock != null ? parseInt(data.stock, 10) : 0,
          sizes: selectedSizes.length > 0 ? selectedSizes : undefined,
          hasVariants: variantCombinations.length > 0,
          variantAttributes: attributeGroups
            .filter(g => g.values.length > 0)
            .map(g => ({ name: g.name, values: g.values })),
          variants:
            variantCombinations.length > 0
              ? variantCombinations.map(c => ({
                  attributes: c.attributes,
                  price: c.price,
                  stock: c.stock,
                  sku: c.sku || undefined,
                }))
              : undefined,
          weight: data.weight ? parseFloat(data.weight) : undefined,
          length: data.length ? parseFloat(data.length) : undefined,
          breadth: data.breadth ? parseFloat(data.breadth) : undefined,
          width: data.width ? parseFloat(data.width) : undefined,
          unit: 'Piece',
          productType,
          bookMeta: bookMeta?.isBook || productType !== 'physical' ? bookMeta : undefined,
          samplePdfUrl: samplePdfUrl.trim() || null,
          ebookUrl: ebookUrl.trim() || null,
        };

        await updateProduct({
          id: product.id,
          body: payload,
          params: { companyId: user?.companyId },
        }).unwrap();
        toast.success(
          asDraft
            ? t('productForm.productSavedAsDraft')
            : t('productForm.productUpdated'),
        );
        navigate('/products');
      } catch (err) {
        toast.error(err?.data?.message || t('productForm.productUpdateFailed'));
      }
    },
    [
      product,
      thumbnailFile,
      attributeGroups,
      variantCombinations,
      bookMeta,
      productType,
      samplePdfUrl,
      ebookUrl,
      thumbnailUrl,
      imageFiles,
      categoryOption,
      selectedSizes,
      variants,
      uploadImage,
      updateProduct,
      user,
      navigate,
      t,
    ],
  );

  if (isLoadingProduct || !product) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50 dark:bg-slate-900">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-500 dark:text-slate-400 font-medium">
            {t('products.loadingProductDetails')}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 pb-20">
      <ProductFormHeader
        title={t('productForm.editProduct')}
        backLabel={t('productForm.backToProductList')}
      />

      <div className="max-w-[1600px] mx-auto p-6 pt-8">
        <form
          onSubmit={handleSubmit(d => onSubmit(d, { asDraft: false }))}
          className="grid grid-cols-12 gap-8"
        >
          <div className="col-span-12 lg:col-span-8 space-y-8">
            <ProductCoverImageSection
              thumbnailFile={thumbnailFile}
              thumbnailUrl={thumbnailUrl}
              setThumbnailFile={setThumbnailFile}
              setThumbnailUrl={setThumbnailUrl}
            />
            <ProductImagesSection
              imageFiles={imageFiles}
              setImageFiles={setImageFiles}
              imageUrlInput={imageUrlInput}
              setImageUrlInput={setImageUrlInput}
              removeImage={removeImage}
            />
            <ProductNameSection register={register} errors={errors} />
            <ProductCategorySection
              categoryOptions={categoryOptions}
              categoryOption={categoryOption}
              setCategoryOption={setCategoryOption}
            />
            <ProductBookSection
              bookMeta={bookMeta}
              setBookMeta={setBookMeta}
              productType={productType}
              setProductType={setProductType}
              samplePdfUrl={samplePdfUrl}
              setSamplePdfUrl={setSamplePdfUrl}
              ebookUrl={ebookUrl}
              setEbookUrl={setEbookUrl}
            />

            <ProductDescriptionSection
              control={control}
              errors={errors}
              watchedName={watchedName}
              fieldPrefix="description_en"
              langLabel="English"
            />
            <ProductDescriptionSection
              control={control}
              errors={errors}
              watchedName={watchedName}
              fieldPrefix="description_bn"
              langLabel="বাংলা"
            />
          </div>

          <div className="col-span-12 lg:col-span-4 space-y-6 sticky top-24 h-fit">
            <ProductShippingSection register={register} errors={errors} />
            <ProductAttributeGroupSection
              attributeGroups={attributeGroups}
              setAttributeGroups={setAttributeGroups}
            />
            <ProductVariantCombinationSection
              attributeGroups={attributeGroups}
              variantCombinations={variantCombinations}
              setVariantCombinations={setVariantCombinations}
              basePrice={parseFloat(watch('price')) || 0}
              baseStock={parseInt(watch('stock')) || 0}
            />
            <ProductPricingSection register={register} errors={errors} />
            <ProductFormActions
              handleSubmit={handleSubmit}
              onSubmit={onSubmit}
              isUpdating={isUpdating}
              isUploading={isUploading}
              isValid={isValid}
              submitLabel={t('productForm.publish')}
              savingLabel={t('productForm.saving')}
            />
          </div>
        </form>
      </div>
    </div>
  );
}
