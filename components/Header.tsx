// Implementing the Header component to display the application title and logo.
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="shadow-sm bg-gradient-to-r from-brand-100 via-brand-200 to-brand-300 bg-[length:200%_200%] animate-gradient">
      <div className="max-w-7xl mx-auto py-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
            <div className="flex items-center">
                 <svg className="h-8 w-auto text-brand-700" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path fillRule="evenodd" clipRule="evenodd" d="M4 2C2.89543 2 2 2.89543 2 4V20C2 21.1046 2.89543 22 4 22H20C21.1046 22 22 21.1046 22 20V4C22 2.89543 21.1046 2 20 2H4ZM9 11C9 10.4477 9.44772 10 10 10H14C14.5523 10 15 10.4477 15 11V15C15 15.5523 14.5523 16 14 16H10C9.44772 16 9 15.5523 9 15V11ZM7 6C6.44772 6 6 6.44772 6 7V8C6 8.55228 6.44772 9 7 9H17C17.5523 9 18 8.55228 18 8V7C18 6.44772 17.5523 6 17 6H7Z" />
                </svg>
                <h1 className="ml-3 text-2xl font-bold text-brand-950">
                    SyllabAI
                </h1>
            </div>
        </div>
      </div>
    </header>
  );
};

export default Header;