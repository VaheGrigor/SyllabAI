// Implementing the main App component to resolve module errors and provide application structure.
import React, { useState } from 'react';
import Header from './components/Header';
import Spinner from './components/Spinner';
import CoursePreview from './components/CoursePreview';
import FileUpload from './components/FileUpload';
import { CoursePlan, Module, Assignment } from './types';
import { generateCoursePlanFromSyllabus, placeDocumentInCourse, isSyllabus } from './services/geminiService';
import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';

// Configure the PDF.js worker to avoid errors.
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://esm.sh/pdfjs-dist@^4.4.172/build/pdf.worker.min.js`;

const readFileAsText = async (file: File): Promise<string> => {
  const extension = file.name.split('.').pop()?.toLowerCase();
  
  if (extension === 'docx') {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  }
  
  if (extension === 'pdf') {
    const arrayBuffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
    const pdf = await loadingTask.promise;
    let text = '';
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      text += content.items.map((item: any) => item.str).join(' ') + '\n';
    }
    return text;
  }

  // Fallback for .txt and other text files
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(event.target?.result as string);
    reader.onerror = (error) => reject(error);
    reader.readAsText(file);
  });
};


const App: React.FC = () => {
  const [coursePlan, setCoursePlan] = useState<CoursePlan | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFilesUpload = async (files: File[]) => {
    if (files.length === 0) {
      setError("Please upload at least one file.");
      return;
    }
    setIsLoading(true);
    setError(null);
    setCoursePlan(null);

    try {
      // 1. Read all files into memory first
      const documents = await Promise.all(
        files.map(async (file) => ({
          file,
          text: await readFileAsText(file),
        }))
      );

      // 2. Identify the syllabus by its content
      let syllabusDoc: { file: File; text: string } | null = null;
      for (const doc of documents) {
        if (await isSyllabus(doc.text)) {
          syllabusDoc = doc;
          break; // Found it, stop searching
        }
      }

      if (!syllabusDoc) {
        throw new Error("Could not identify a syllabus among the uploaded documents. Please ensure one of the documents is a course syllabus.");
      }
      
      const syllabusFile = syllabusDoc.file;
      const syllabusText = syllabusDoc.text;
      const otherDocs = documents.filter(doc => doc.file !== syllabusFile);


      // 3. Generate the base plan from the syllabus
      let plan = await generateCoursePlanFromSyllabus(syllabusText);

      // 4. Add the syllabus file itself as a downloadable item in the first module
      if (plan.modules.length > 0) {
          const syllabusItem: Assignment = {
              title: 'Course Syllabus',
              type: 'page',
              file: syllabusFile,
              fileName: syllabusFile.name
          };
          plan.modules[0].items.unshift(syllabusItem);
      } else {
        // If syllabus parsing yielded no modules, create a default one
        const syllabusModule: Module = {
          title: 'Course Information',
          items: [{
            title: 'Course Syllabus',
            type: 'page',
            file: syllabusFile,
            fileName: syllabusFile.name
          }]
        };
        plan.modules.push(syllabusModule);
      }
      
      // 5. Process and place all other files
      for (const doc of otherDocs) {
        const { file, text: documentText } = doc;
        try {
          const { targetModuleTitle, newItem } = await placeDocumentInCourse(documentText, file.name, plan);
          
          const targetModule = plan.modules.find(m => m.title === targetModuleTitle);
          const itemWithFile: Assignment = { ...newItem, file };

          if (targetModule) {
            targetModule.items.push(itemWithFile);
          } else {
            // If the AI specified a module that doesn't exist, create it.
            plan.modules.push({ title: targetModuleTitle, items: [itemWithFile] });
          }
        } catch(e) {
           console.error(`Skipping file ${file.name} due to a processing error:`, e);
           // This error is logged but doesn't stop the whole process
        }
      }

      setCoursePlan(plan);

    } catch (e) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError('An unexpected error occurred during processing.');
      }
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="bg-gray-50 min-h-screen">
      <Header />
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          
          <div className="space-y-6 lg:col-span-1">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">Upload Documents</h2>
              <p className="mt-1 text-sm text-gray-600">
                Upload your syllabus (.pdf, .docx) and all course materials. The AI will create the structure and organize your files automatically.
              </p>
            </div>
            <FileUpload onUpload={handleFilesUpload} isLoading={isLoading} />
          </div>

          <div className="space-y-6 lg:col-span-2">
            {isLoading ? (
              <Spinner message="Analyzing documents and building course structure..." />
            ) : error ? (
              <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-md">
                <h3 className="font-bold">Error</h3>
                <pre className="whitespace-pre-wrap font-sans">{error}</pre>
              </div>
            ) : (
                <CoursePreview coursePlan={coursePlan} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
