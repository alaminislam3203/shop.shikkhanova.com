// components/sections/ProductAttributeGroupSection.jsx
import { useState, useCallback } from 'react';
import { X, Plus } from 'lucide-react';

function ProductAttributeGroupSection({ attributeGroups, setAttributeGroups }) {
  const [newGroupName, setNewGroupName] = useState('');
  const [valueInputs, setValueInputs] = useState({}); // groupId -> current input text

  const addGroup = useCallback(() => {
    const name = newGroupName.trim();
    if (!name) return;
    // duplicate নাম চেক
    if (
      attributeGroups.some(g => g.name.toLowerCase() === name.toLowerCase())
    ) {
      return;
    }
    setAttributeGroups(prev => [...prev, { id: Date.now(), name, values: [] }]);
    setNewGroupName('');
  }, [newGroupName, attributeGroups, setAttributeGroups]);

  const removeGroup = useCallback(
    groupId => {
      setAttributeGroups(prev => prev.filter(g => g.id !== groupId));
    },
    [setAttributeGroups],
  );

  const addValue = useCallback(
    groupId => {
      const value = (valueInputs[groupId] || '').trim();
      if (!value) return;
      setAttributeGroups(prev =>
        prev.map(g => {
          if (g.id !== groupId) return g;
          if (g.values.includes(value)) return g; // duplicate skip
          return { ...g, values: [...g.values, value] };
        }),
      );
      setValueInputs(prev => ({ ...prev, [groupId]: '' }));
    },
    [valueInputs, setAttributeGroups],
  );

  const removeValue = useCallback(
    (groupId, value) => {
      setAttributeGroups(prev =>
        prev.map(g =>
          g.id === groupId
            ? { ...g, values: g.values.filter(v => v !== value) }
            : g,
        ),
      );
    },
    [setAttributeGroups],
  );

  return (
    <div className="rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
          Variant Attributes (Optional)
        </h3>
        <p className="text-xs text-gray-500 mt-0.5">
          Color, Size, Weight ইত্যাদি যোগ করুন — না দিলে সিম্পল প্রোডাক্ট হিসেবে
          থাকবে
        </p>
      </div>

      {/* নতুন attribute group যোগ */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="e.g. Color, Size, Weight"
          value={newGroupName}
          onChange={e => setNewGroupName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addGroup())}
          className="flex-1 rounded-lg border border-gray-300 dark:border-slate-700 px-3 py-2 text-sm bg-transparent"
        />
        <button
          type="button"
          onClick={addGroup}
          className="flex items-center gap-1 px-3 py-2 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700"
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {/* Groups list */}
      <div className="space-y-3">
        {attributeGroups.map(group => (
          <div
            key={group.id}
            className="rounded-lg border border-gray-200 dark:border-slate-700 p-3"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-800 dark:text-gray-200">
                {group.name}
              </span>
              <button
                type="button"
                onClick={() => removeGroup(group.id)}
                className="text-red-500 hover:text-red-700"
              >
                <X size={14} />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 mb-2">
              {group.values.map(val => (
                <span
                  key={val}
                  className="flex items-center gap-1 text-xs bg-gray-100 dark:bg-slate-800 px-2 py-1 rounded-full"
                >
                  {val}
                  <button
                    type="button"
                    onClick={() => removeValue(group.id, val)}
                    className="hover:text-red-500"
                  >
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder={`Add ${group.name} value (e.g. ${
                  group.name.toLowerCase() === 'color' ? 'Red' : 'XL'
                })`}
                value={valueInputs[group.id] || ''}
                onChange={e =>
                  setValueInputs(prev => ({
                    ...prev,
                    [group.id]: e.target.value,
                  }))
                }
                onKeyDown={e =>
                  e.key === 'Enter' && (e.preventDefault(), addValue(group.id))
                }
                className="flex-1 rounded-lg border border-gray-300 dark:border-slate-700 px-2.5 py-1.5 text-xs bg-transparent"
              />
              <button
                type="button"
                onClick={() => addValue(group.id)}
                className="px-2.5 py-1.5 rounded-lg bg-gray-800 text-white text-xs"
              >
                Add
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default ProductAttributeGroupSection;
