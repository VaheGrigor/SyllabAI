// Implementing the CoursePreview component to display the generated course structure, including modules and their items.
import React from 'react';
import { CoursePlan, Module, Assignment } from '../types';
import Icon from './Icon';
import Button from './Button';

interface CoursePreviewProps {
  coursePlan: CoursePlan | null;
}

const ItemIcon: React.FC<{ type: Assignment['type'] }> = ({ type }) => {
  let iconName: 'assignment' | 'discussion' | 'quiz' | 'page' = 'page';
  switch (type) {
    case 'assignment':
      iconName = 'assignment';
      break;
    case 'discussion':
      iconName = 'discussion';
      break;
    case 'quiz':
      iconName = 'quiz';
      break;
    case 'page':
      iconName = 'page';
      break;
  }
  return <Icon name={iconName} className="h-5 w-5 text-gray-500 mr-3 flex-shrink-0" />;
};

const CoursePreview: React.FC<CoursePreviewProps> = ({ coursePlan }) => {
  if (!coursePlan || !coursePlan.modules || coursePlan.modules.length === 0) {
    return (
      <div className="text-center py-12 px-4 bg-white border border-gray-200 rounded-lg h-full flex flex-col justify-center items-center">
        <Icon name="upload" className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-lg font-medium text-gray-900">Ready to Build Your Course</h3>
        <p className="mt-1 text-sm text-gray-500">
          Upload your syllabus and course documents to get started.
        </p>
      </div>
    );
  }

  const handleSaveToCanvas = () => {
    alert('This feature is for demonstration purposes. In a real application, this would save the course structure to Canvas.');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Generated Course Structure</h2>
        <Button variant="primary" onClick={handleSaveToCanvas}>
            <Icon name="cloudUpload" className="h-5 w-5 mr-2 -ml-1" />
            Save to Canvas
        </Button>
      </div>
      <div className="space-y-4">
        {coursePlan.modules.map((module: Module, moduleIndex: number) => (
          <div key={moduleIndex} className="bg-white border border-gray-200 rounded-lg shadow-sm">
            <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 rounded-t-lg">
              <h3 className="text-lg font-semibold text-gray-800">{module.title}</h3>
            </div>
            <ul className="divide-y divide-gray-200">
              {module.items.map((item: Assignment, itemIndex: number) => (
                <li key={itemIndex} className="px-4 py-4 flex items-center justify-between">
                  <div className="flex items-center min-w-0">
                    <ItemIcon type={item.type} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{item.title}</p>
                      <div className="flex items-center flex-wrap gap-x-4 text-xs text-gray-500 mt-1">
                        <span>{item.type.charAt(0).toUpperCase() + item.type.slice(1)}</span>
                        {item.points && <span>{item.points} pts</span>}
                        {item.dueDate && <span>Due: {item.dueDate}</span>}
                        {item.file && item.fileName && (
                           <a 
                                href={URL.createObjectURL(item.file)} 
                                download={item.fileName}
                                className="flex items-center text-brand-600 hover:text-brand-800 hover:underline"
                                onClick={(e) => e.stopPropagation()}
                            >
                             <Icon name="document" className="h-4 w-4 mr-1"/>
                             {item.fileName}
                           </a>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
              {module.items.length === 0 && (
                <li className="px-4 py-4 text-sm text-gray-500">No items in this module.</li>
              )}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default CoursePreview;