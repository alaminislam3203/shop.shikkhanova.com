import React, { useCallback, useState } from 'react';
import { Controller, useFieldArray } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { GripVertical, Trash2, Plus, X, Sparkles } from 'lucide-react';
import { nanoid } from 'nanoid';
import { useSuggestDescriptionMutation } from '@/admin/features/dashboard/dashboardApiSlice';
import { useSelector } from 'react-redux';

const BLOCK_TYPES = [
  'heading',
  'subheading',
  'paragraph',
  'bullet',
  'highlight',
];

const BADGE_CLASSES = {
  heading:
    'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300',
  subheading:
    'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300',
  paragraph: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400',
  bullet:
    'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300',
  highlight:
    'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
};

export default function ProductDescriptionSection({
  control,
  errors,
  watchedName,
  fieldPrefix = 'description_en',
  langLabel = 'English',
}) {
  const { t } = useTranslation();
  const [suggestDescription] = useSuggestDescriptionMutation();
  const authUser = useSelector(state => state.auth.user);
  const [loadingIndex, setLoadingIndex] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [lang, setLang] = useState('bn');

  const { fields, append, remove, move, update } = useFieldArray({
    control,
    name: `${fieldPrefix}.blocks`,
    shouldUnregister: false,
  });

  const addBlock = type => {
    if (type === 'bullet') {
      append({ id: nanoid(), type, content: [''] });
    } else {
      append({ id: nanoid(), type, content: '' });
    }
  };

  const handleDragEnd = result => {
    if (!result.destination) return;
    move(result.source.index, result.destination.index);
  };

  const updateBlockContent = useCallback(
    (index, content) => {
      const block = fields[index];
      update(index, { ...block, content });
    },
    [fields, update],
  );

  const updateBlockType = (index, type) => {
    const block = fields[index];
    const content = type === 'bullet' ? [''] : '';
    update(index, { ...block, type, content });
  };

  const addBulletItem = blockIndex => {
    const block = fields[blockIndex];
    update(blockIndex, { ...block, content: [...(block.content || []), ''] });
  };

  const updateBulletItem = (blockIndex, itemIndex, value) => {
    const block = fields[blockIndex];
    const next = (block.content || []).map((c, i) =>
      i === itemIndex ? value : c,
    );
    update(blockIndex, { ...block, content: next });
  };

  const removeBulletItem = (blockIndex, itemIndex) => {
    const block = fields[blockIndex];
    update(blockIndex, {
      ...block,
      content: (block.content || []).filter((_, i) => i !== itemIndex),
    });
  };

  const generateSummary = async (currentValue, onChange) => {
    setSummaryLoading(true);
    try {
      const res = await suggestDescription({
        body: {
          context: currentValue || '',
          type: 'product',
          title: watchedName,
          lang,
        },
        params: { companyId: authUser?.companyId },
      }).unwrap();
      onChange(res?.suggestion || '');
    } catch (e) {
      console.error('AI summary failed:', e);
    } finally {
      setSummaryLoading(false);
    }
  };

  const generateBlock = async (index, type, currentContent) => {
    setLoadingIndex(index);
    try {
      const res = await suggestDescription({
        body: {
          context: `Generate a "${type}" block for a product named "${watchedName}". Current: ${currentContent}`,
          type: 'product',
          title: watchedName,
          lang,
        },
        params: { companyId: authUser?.companyId },
      }).unwrap();

      const suggestion = res?.suggestion || '';
      if (type === 'bullet') {
        const items = suggestion
          .split('\n')
          .map(s => s.replace(/^[-•]\s*/, '').trim())
          .filter(Boolean);
        updateBlockContent(index, items.length > 0 ? items : ['']);
      } else {
        updateBlockContent(index, suggestion);
      }
    } catch (e) {
      console.error('AI block failed:', e);
    } finally {
      setLoadingIndex(null);
    }
  };

  return (
    <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-6">
      {/* Language selector */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-500 font-medium">AI ভাষা:</span>
        <div className="flex items-center gap-1 rounded-xl border border-gray-200 dark:border-gray-700 p-1 bg-gray-50/50 dark:bg-black/20">
          {['en', 'bn', 'bn-Latn'].map(l => (
            <button
              key={l}
              type="button"
              onClick={() => setLang(l)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 ${
                lang === l
                  ? 'bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300 shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-200/50 dark:hover:bg-gray-800'
              }`}
            >
              {l === 'en' ? 'EN' : l === 'bn' ? 'বাংলা' : 'Minglish'}
            </button>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-black/80 dark:text-white/80">
          {t('productForm.summary') || 'Summary'}
        </label>
        <Controller
          name={`${fieldPrefix}.summary`}
          control={control}
          render={({ field }) => (
            <div className="space-y-2">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    generateSummary(field.value || '', field.onChange)
                  }
                  disabled={summaryLoading}
                  className="text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-indigo-200 text-indigo-600 bg-indigo-50 dark:bg-indigo-900/20 dark:border-indigo-700 dark:text-indigo-400 hover:bg-indigo-100 transition-all font-bold"
                >
                  <Sparkles
                    className={`w-3.5 h-3.5 ${summaryLoading ? 'animate-spin' : ''}`}
                  />
                  {summaryLoading ? t('productForm.generating', 'Generating...') : t('productForm.writeWithAI', 'Write with AI')}
                </button>
              </div>
              <textarea
                {...field}
                rows={3}
                placeholder={
                  t('productForm.summaryPlaceholder') ||
                  'Short product summary...'
                }
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-black/20 text-sm focus:outline-none focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 transition-all"
              />
            </div>
          )}
        />
      </div>

      {/* Blocks */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-black/80 dark:text-white/80">
          {t('productForm.contentBlocks') || 'Content blocks'}
        </label>

        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="desc-blocks">
            {provided => (
              <div
                ref={provided.innerRef}
                {...provided.droppableProps}
                className="space-y-3"
              >
                {fields.map((field, index) => (
                  <Draggable
                    key={field.id}
                    draggableId={`block-${field.id}`}
                    index={index}
                  >
                    {(drag, snapshot) => (
                      <div
                        ref={drag.innerRef}
                        {...drag.draggableProps}
                        className={`flex gap-2 items-start ${snapshot.isDragging ? 'opacity-75' : ''}`}
                      >
                        <div
                          {...drag.dragHandleProps}
                          className="mt-3 text-gray-300 dark:text-gray-600 cursor-grab active:cursor-grabbing"
                        >
                          <GripVertical size={16} />
                        </div>

                        <div className="flex-1 border border-gray-200 dark:border-gray-700 rounded-xl p-3 bg-gray-50/50 dark:bg-black/10 space-y-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-xs font-medium px-2 py-1 rounded-md ${BADGE_CLASSES[field.type]}`}
                            >
                              {t(`productForm.blockTypes.${field.type}`)}
                            </span>
                            <select
                              value={field.type}
                              onChange={e =>
                                updateBlockType(index, e.target.value)
                              }
                              className="text-xs border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 bg-white dark:bg-black/30 text-gray-700 dark:text-gray-300"
                            >
                              {BLOCK_TYPES.map(type => (
                                <option key={type} value={type}>
                                  {t(`productForm.blockTypes.${type}`)}
                                </option>
                              ))}
                            </select>
                            <div className="flex-1" />

                            {/* AI Button */}
                            <button
                              type="button"
                              onClick={() =>
                                generateBlock(
                                  index,
                                  field.type,
                                  Array.isArray(field.content)
                                    ? field.content.join(', ')
                                    : field.content || '',
                                )
                              }
                              disabled={loadingIndex === index}
                              className="text-xs flex items-center gap-1 px-2.5 py-1 rounded-lg border border-indigo-200 dark:border-indigo-700 text-indigo-500 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all font-medium"
                            >
                              <Sparkles
                                className={`w-3 h-3 ${loadingIndex === index ? 'animate-spin' : ''}`}
                              />
                              {loadingIndex === index ? '...' : 'AI'}
                            </button>

                            <button
                              type="button"
                              onClick={() => remove(index)}
                              className="text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 p-1 rounded-lg transition-all"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          {field.type === 'bullet' ? (
                            <div className="space-y-1.5">
                              {(field.content || []).map((item, i) => (
                                <div
                                  key={i}
                                  className="flex items-center gap-2"
                                >
                                  <span className="text-gray-400 text-sm">
                                    •
                                  </span>
                                  <input
                                    type="text"
                                    value={item}
                                    onChange={e =>
                                      updateBulletItem(index, i, e.target.value)
                                    }
                                    placeholder={`${t('productForm.item', 'Item')} ${i + 1}`}
                                    className="flex-1 text-sm px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 focus:outline-none focus:border-indigo-400"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => removeBulletItem(index, i)}
                                    className="text-gray-300 hover:text-red-400 p-0.5"
                                  >
                                    <X size={13} />
                                  </button>
                                </div>
                              ))}
                              <button
                                type="button"
                                onClick={() => addBulletItem(index)}
                                className="text-xs text-indigo-500 hover:text-indigo-700 flex items-center gap-1 mt-1"
                              >
                                <Plus size={12} /> {t('productForm.addItem')}
                              </button>
                            </div>
                          ) : (
                            <textarea
                              value={field.content || ''}
                              onChange={e =>
                                updateBlockContent(index, e.target.value)
                              }
                              rows={field.type === 'paragraph' ? 3 : 1}
                              placeholder={t('productForm.blockPlaceholder', {
                                type: t(`productForm.blockTypes.${field.type}`),
                              })}
                              className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-black/20 resize-none focus:outline-none focus:border-indigo-400"
                            />
                          )}
                        </div>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        {/* Add buttons */}
        <div className="flex flex-wrap gap-2 pt-1">
          {BLOCK_TYPES.map(type => (
            <button
              key={type}
              type="button"
              onClick={() => addBlock(type)}
              className="text-xs px-3 py-1.5 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 text-gray-500 hover:border-indigo-400 hover:text-indigo-600 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10 transition-all flex items-center gap-1"
            >
              <Plus size={11} /> {t(`productForm.blockTypes.${type}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
