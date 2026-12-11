// components/input/BlockEditor.jsx
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  Heading,
  Type,
  AlignLeft,
  List,
  Sparkles,
} from 'lucide-react';

const BLOCK_TYPES = [
  { value: 'heading', label: 'Heading', icon: Heading },
  { value: 'subheading', label: 'Subheading', icon: Type },
  { value: 'paragraph', label: 'Paragraph', icon: AlignLeft },
  { value: 'bullet', label: 'Bullet List', icon: List },
  { value: 'highlight', label: 'Highlight', icon: Sparkles },
];

const generateId = () =>
  `block_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;

const BlockEditor = ({ blocks = [], onChange }) => {
  const { t } = useTranslation();

  const addBlock = type => {
    const newBlock = {
      id: generateId(),
      type,
      content: type === 'bullet' ? [''] : '',
    };
    onChange([...blocks, newBlock]);
  };

  const updateBlock = (id, content) => {
    onChange(blocks.map(b => (b.id === id ? { ...b, content } : b)));
  };

  const changeBlockType = (id, type) => {
    onChange(
      blocks.map(b =>
        b.id === id
          ? { ...b, type, content: type === 'bullet' ? [''] : '' }
          : b,
      ),
    );
  };

  const removeBlock = id => {
    onChange(blocks.filter(b => b.id !== id));
  };

  const moveBlock = (index, direction) => {
    const newIndex = index + direction;
    if (newIndex < 0 || newIndex >= blocks.length) return;
    const updated = [...blocks];
    [updated[index], updated[newIndex]] = [updated[newIndex], updated[index]];
    onChange(updated);
  };

  const updateBulletItem = (id, itemIndex, value) => {
    onChange(
      blocks.map(b => {
        if (b.id !== id) return b;
        const items = [...(b.content || [])];
        items[itemIndex] = value;
        return { ...b, content: items };
      }),
    );
  };

  const addBulletItem = id => {
    onChange(
      blocks.map(b =>
        b.id === id ? { ...b, content: [...(b.content || []), ''] } : b,
      ),
    );
  };

  const removeBulletItem = (id, itemIndex) => {
    onChange(
      blocks.map(b => {
        if (b.id !== id) return b;
        const items = (b.content || []).filter((_, i) => i !== itemIndex);
        return { ...b, content: items };
      }),
    );
  };

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        const meta = BLOCK_TYPES.find(bt => bt.value === block.type);
        const Icon = meta?.icon || Type;

        return (
          <div
            key={block.id}
            className="border border-gray-200 dark:border-gray-700 rounded-xl p-4 bg-gray-50 dark:bg-black/20 space-y-3"
          >
            {/* Header row: type selector + controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-indigo-500 shrink-0" />
                <select
                  value={block.type}
                  onChange={e => changeBlockType(block.id, e.target.value)}
                  className="text-sm font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {BLOCK_TYPES.map(bt => (
                    <option key={bt.value} value={bt.value}>
                      {bt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveBlock(index, -1)}
                  disabled={index === 0}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveBlock(index, 1)}
                  disabled={index === blocks.length - 1}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(block.id)}
                  className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content input based on type */}
            {block.type === 'bullet' ? (
              <div className="space-y-2 pl-2">
                {(block.content || []).map((item, itemIndex) => (
                  <div key={itemIndex} className="flex items-center gap-2">
                    <span className="text-gray-400">•</span>
                    <input
                      type="text"
                      value={item}
                      onChange={e =>
                        updateBulletItem(block.id, itemIndex, e.target.value)
                      }
                      placeholder={t('blockEditor.bulletPlaceholder')}
                      className="flex-1 text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => removeBulletItem(block.id, itemIndex)}
                      className="p-1 text-gray-400 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => addBulletItem(block.id)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t('blockEditor.addBulletItem')}
                </button>
              </div>
            ) : block.type === 'paragraph' || block.type === 'highlight' ? (
              <textarea
                value={block.content || ''}
                onChange={e => updateBlock(block.id, e.target.value)}
                rows={3}
                placeholder={t(`blockEditor.${block.type}Placeholder`)}
                className="w-full text-sm bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
              />
            ) : (
              <input
                type="text"
                value={block.content || ''}
                onChange={e => updateBlock(block.id, e.target.value)}
                placeholder={t(`blockEditor.${block.type}Placeholder`)}
                className="w-full text-sm font-semibold bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            )}
          </div>
        );
      })}

      {/* Add block buttons */}
      <div className="flex flex-wrap gap-2 pt-2">
        {BLOCK_TYPES.map(bt => {
          const Icon = bt.icon;
          return (
            <button
              key={bt.value}
              type="button"
              onClick={() => addBlock(bt.value)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-gray-900 border border-dashed border-gray-300 dark:border-gray-700 rounded-lg text-gray-600 dark:text-gray-300 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
            >
              <Icon className="w-3.5 h-3.5" />
              <Plus className="w-3 h-3" />
              {bt.label}
            </button>
          );
        })}
      </div>

      {blocks.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-6">
          {t('blockEditor.emptyState')}
        </p>
      )}
    </div>
  );
};

export default BlockEditor;
