'use client';

import PictureDisplay from '../picture/PictureDisplay';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  faLocationDot,
  faTag,
  faCheck,
  faWandMagicSparkles,
} from '@fortawesome/free-solid-svg-icons';

import {
  getPictureTitle,
  pictureCategories,
  PictureCategory,
  PictureCategoryValue,
  PictureSubcategoryValue,
} from '@simpictures/shared';
import { getSubcategoryOptions } from '@/lib/utils/pictureCategoryFields';
import { ApiResponse } from '@/types/response';
import type { PictureRow } from '@/db/queries/pictures';
import ThemedReactSelect from '@/components/common/ThemedReactSelect';
import { Button } from '@/components/common/Button';
import FormMessage from '@/components/common/FormMessage';
import FormGroup from '@/components/common/FormGroup';
import BlockElement from '@/components/common/BlockElement';
import WarningBlock from '@/components/common/WarningBlock';
import { ThemedLink } from '@/components/common/ThemedLink';
import PictureFullscreen from '../picture/PictureFullscreen';
import { generatePfpWithPreview } from '@/lib/utils/generatePfpWithPreview';
import { displayDate } from '@/lib/utils/displayDate';

type CategoryOption = { value: PictureCategoryValue; label: string };
type SubcategoryOption = { value: PictureSubcategoryValue; label: string };

type CategorizeFormInputs = {
  category: CategoryOption | null;
  subcategory: SubcategoryOption | null;
};

const DEFAULT_CATEGORY = 'aircraft' as const;

function toOption(category: PictureCategory): CategoryOption {
  return { value: category.value, label: category.label };
}

/*
 * Pictures from before categories existed stored the subcategory in the bare
 * `locationPrefix` column, so the pair is usually already known and is offered
 * pre-selected rather than retyped.
 *
 * "Aircraft" owns almost every value the column actually holds, and is the
 * category the title builder assumes for it, so it is both the tiebreak for
 * values two categories share (`ramp`) and the default when the column is
 * empty or holds something unrecognised. Values from other categories still
 * turn up, though — the screener edit and accept paths mirror the subcategory
 * into this column whatever the category — so the other categories are
 * searched before falling back.
 */
function guessFromLocationPrefix(locationPrefix: string | null): {
  category: CategoryOption;
  subcategory: SubcategoryOption | null;
} {
  const aircraftCategory = pictureCategories.find(
    (cat) => cat.value === DEFAULT_CATEGORY,
  )!;
  const fallback = { category: toOption(aircraftCategory), subcategory: null };
  if (!locationPrefix) return fallback;

  const owner =
    (aircraftCategory.subcategories.some(
      (sub) => sub.value === locationPrefix,
    ) &&
      aircraftCategory) ||
    pictureCategories.find((cat) =>
      cat.subcategories.some((sub) => sub.value === locationPrefix),
    );
  if (!owner) return fallback;

  const subcategory = owner.subcategories.find(
    (sub) => sub.value === locationPrefix,
  )!;

  return {
    category: toOption(owner),
    subcategory: { value: subcategory.value, label: subcategory.label },
  };
}

const CategorizePictureCard = ({
  id,
  data,
}: {
  id: number;
  data: PictureRow;
}) => {
  const router = useRouter();
  const {
    handleSubmit,
    setError,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitSuccessful, isSubmitting },
  } = useForm<CategorizeFormInputs>({ mode: 'onChange' });

  const [fullscreen, setFullscreen] = useState(false);

  const guessed = guessFromLocationPrefix(data.locationPrefix);

  const pullMutation = useMutation({
    mutationFn: async (): Promise<ApiResponse<{ previewUuid: string }>> => {
      const res = await fetch('/api/v1/moderation/categorization/pull', {
        method: 'POST',
      });
      const response = await res.json();
      if (!res.ok) throw new Error(response.message ?? 'Unexpected error');
      return response;
    },
    onSuccess: (response) => {
      if (response.data)
        router.push(`/moderation/categorize/${response.data.previewUuid}`);
    },
  });

  // A category already stored on the picture wins over the guess; only the
  // missing half is filled in from `locationPrefix`.
  useEffect(() => {
    const guess = guessFromLocationPrefix(data.locationPrefix);
    const stored = data.category
      ? pictureCategories.find((cat) => cat.value === data.category)
      : undefined;
    const category = stored ? toOption(stored) : guess.category;

    // Whichever half the subcategory comes from, it has to belong to the
    // category above or the select would hold a value it cannot offer.
    const subcategoryValue = data.subcategory ?? guess.subcategory?.value;
    const subcategory =
      getSubcategoryOptions(category.value).find(
        (sub) => sub.value === subcategoryValue,
      ) ?? null;

    reset({ category, subcategory });
  }, [data, reset]);

  const categoryValue = useWatch({ control, name: 'category' });

  const onSubmit = async (formData: CategorizeFormInputs) => {
    const res = await fetch('/api/v1/moderation/categorization/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        picture: id,
        category: formData.category?.value,
        subcategory: formData.subcategory?.value,
      }),
    });

    const response = await res.json();
    if (response.fieldErrors) {
      Object.entries(response.fieldErrors).forEach(([field, message]) => {
        if (field) {
          setError(field as keyof CategorizeFormInputs, {
            type: 'server',
            message: message as string,
          });
        }
      });
      return false;
    }

    if (!res.ok) {
      setError('root', { type: 'server', message: response.message });
      return false;
    }

    return true;
  };

  return (
    <>
      <PictureFullscreen
        fullscreen={fullscreen}
        setFullscreen={setFullscreen}
        image={data.image}
        alt={getPictureTitle(
          { ...data, username: data.userUsername },
          { seo: true },
        )}
        aspectRatio={data.aspectRatio}
        previewHash={data.previewHash}
        noRounded
        storageVersion={data.storageVersion}
      />
      <BlockElement id={id.toString()}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <PictureDisplay
            image={data.image}
            alt={getPictureTitle(data, { seo: true })}
            aspectRatio={data.aspectRatio}
            isProcessing={false}
            storageVersion={data.storageVersion}
            size="full"
            previewHash={data.previewHash}
            onClick={() => setFullscreen(true)}
            noRounded
          />
          <div className="px-6 pt-6">
            <Link
              href={`/member/${data.userUsername}`}
              className="flex flex-row group"
            >
              <div className="mr-4">
                <div className="relative w-12.5 h-12.5 border border-sp-gray-200 dark:border-sp-gray-600 rounded-full">
                  <Image
                    {...generatePfpWithPreview(
                      data.userPfp,
                      data.userPfpPreviewHash,
                      data.userPfpStorageVersion,
                      'small',
                    )}
                    fill
                    alt={`${data.userUsername}'s profile picture`}
                    quality={100}
                    className="rounded-full"
                  />
                </div>
              </div>
              <div>
                <span className="font-bold text-xl block whitespace-nowrap">
                  {data.userUsername}
                </span>
                <span className="text-sp-gray-500 dark:text-sp-gray-400 text-sm block whitespace-nowrap">
                  {displayDate(new Date(data.createdAt))}
                </span>
              </div>
            </Link>
          </div>
          <div className="p-6">
            <div className="flex flex-col flex-1 gap-4">
              {/* The picture's own page, for the metadata that settles the
                  category when the image alone does not. Opens in a new tab so
                  the unsaved form survives the detour. */}
              <div>
                <ThemedLink href={`/picture/${data.id}`} withIcon>
                  View picture
                </ThemedLink>
              </div>
              <FormGroup title="Category" className="flex flex-col gap-4 p-4">
                <WarningBlock>
                  <p className="my-2">
                    {guessed.subcategory ? (
                      <>
                        Pre-selected from the legacy subcategory{' '}
                        <b>{guessed.subcategory.label}</b> this picture already
                        carries.
                      </>
                    ) : (
                      <>
                        This picture carries no legacy subcategory, so only the
                        default category is pre-selected.
                      </>
                    )}{' '}
                    Check it against the image before saving.
                  </p>
                </WarningBlock>
                <div className="flex flex-col lg:flex-row gap-4 w-full">
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="category"
                      control={control}
                      rules={{ required: 'Category is required' }}
                      render={({ field }) => (
                        <ThemedReactSelect
                          label="Category"
                          required
                          id="category"
                          options={pictureCategories}
                          icon={faTag}
                          name="category"
                          value={field.value}
                          onChange={(option) => {
                            field.onChange(option);
                            setValue('subcategory', null);
                          }}
                          placeholder="Aircraft"
                          message={errors?.category?.message}
                        />
                      )}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <Controller
                      name="subcategory"
                      control={control}
                      rules={{ required: 'Subcategory is required' }}
                      render={({ field }) => (
                        <ThemedReactSelect
                          label="Subcategory"
                          required
                          id="subcategory"
                          options={
                            categoryValue
                              ? getSubcategoryOptions(categoryValue.value)
                              : []
                          }
                          icon={faLocationDot}
                          name="subcategory"
                          value={field.value}
                          onChange={(option) => field.onChange(option)}
                          placeholder="Cruising above"
                          message={errors?.subcategory?.message}
                        />
                      )}
                    />
                  </div>
                </div>
                {!isSubmitSuccessful && (
                  <Button
                    icon={faCheck}
                    text={isSubmitting ? 'Saving...' : 'Save'}
                    variant="blue"
                    submit
                    disabled={isSubmitting}
                  />
                )}
                {isSubmitSuccessful && (
                  <div>
                    <p>Saved. Pull the next picture to categorize.</p>
                    <div className="mt-4">
                      <Button
                        icon={faWandMagicSparkles}
                        text="Pull picture"
                        variant="blue"
                        onClick={() => pullMutation.mutate()}
                        disabled={pullMutation.isPending}
                      />
                    </div>
                  </div>
                )}
                {pullMutation.isError && (
                  <FormMessage>{pullMutation.error.message}</FormMessage>
                )}
              </FormGroup>
            </div>
            {errors.root && <FormMessage>{errors.root.message}</FormMessage>}
          </div>
        </form>
      </BlockElement>
    </>
  );
};

export default CategorizePictureCard;
