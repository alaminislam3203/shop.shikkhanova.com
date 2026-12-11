interface Block {
  id: string;
  type: 'heading' | 'subheading' | 'paragraph' | 'bullet' | 'highlight';
  content: string | string[];
}

interface DescriptionProps {
  description: {
    id?: string;
    summary?: string;
    blocks: Block[];
  };
}

const Description: React.FC<DescriptionProps> = ({ description }) => {
  return (
    <div className="flex flex-col">
      {description?.summary && (
        <p className="text-sm text-gray-600 mb-3">{description.summary}</p>
      )}

      {description?.blocks?.map(block => {
        switch (block.type) {
          case 'heading':
            return (
              <h2
                key={block.id}
                className="text-xl font-bold text-gray-600 dark:text-white mb-2"
              >
                {block.content as string}
              </h2>
            );
          case 'subheading':
            return (
              <h3
                key={block.id}
                className="text-base font-semibold text-gray-600 dark:text-gray-600 mb-2"
              >
                {block.content as string}
              </h3>
            );
          case 'paragraph':
            return (
              <p
                key={block.id}
                className="text-sm text-gray-600 dark:text-gray-600 leading-relaxed mb-2"
              >
                {block.content as string}
              </p>
            );
          case 'bullet':
            return (
              <ul
                key={block.id}
                className="list-disc pl-5 space-y-1 text-sm text-gray-700 dark:text-gray-700 mb-2"
              >
                {(block.content as string[]).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            );
          case 'highlight':
            return (
              <div
                key={block.id}
                className="bg-amber-50 dark:bg-amber-900/20 border-l-4 border-amber-400 px-4 py-3 rounded-r-xl text-sm text-amber-800 dark:text-amber-800 font-medium mb-2"
              >
                {block.content as string}
              </div>
            );
          default:
            return null;
        }
      })}
    </div>
  );
};

export default Description;

