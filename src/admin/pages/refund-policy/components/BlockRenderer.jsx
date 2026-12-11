// components/refund-policy/BlockRenderer.jsx
import React from 'react';

const BlockRenderer = ({ blocks = [] }) => {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="space-y-5">
      {blocks.map((block, index) => {
        switch (block.type) {
          case 'heading':
            return (
              <h2
                key={index}
                className="text-2xl font-bold text-gray-900 dark:text-white mt-6 first:mt-0"
              >
                {block.text}
              </h2>
            );

          case 'subheading':
            return (
              <h3
                key={index}
                className="text-lg font-semibold text-gray-800 dark:text-gray-200 mt-4"
              >
                {block.text}
              </h3>
            );

          case 'paragraph':
            return (
              <p
                key={index}
                className="text-gray-700 dark:text-gray-300 leading-relaxed text-base"
              >
                {block.text}
              </p>
            );

          case 'list':
          case 'bulletList':
            return (
              <ul
                key={index}
                className="list-disc pl-6 space-y-1.5 text-gray-700 dark:text-gray-300"
              >
                {block.items?.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            );

          case 'numberedList':
            return (
              <ol
                key={index}
                className="list-decimal pl-6 space-y-1.5 text-gray-700 dark:text-gray-300"
              >
                {block.items?.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            );

          case 'quote':
            return (
              <blockquote
                key={index}
                className="border-l-4 border-indigo-400 pl-4 italic text-gray-600 dark:text-gray-400"
              >
                {block.text}
              </blockquote>
            );

          case 'highlight':
            return (
              <div
                key={index}
                className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30 rounded-xl p-4 text-amber-800 dark:text-amber-300"
              >
                {block.text}
              </div>
            );

          case 'divider':
            return (
              <hr
                key={index}
                className="border-gray-100 dark:border-gray-800 my-6"
              />
            );

          default:
            return (
              <p key={index} className="text-gray-700 dark:text-gray-300">
                {block.text || JSON.stringify(block)}
              </p>
            );
        }
      })}
    </div>
  );
};

export default BlockRenderer;
