import React from 'react'

const NotFound: React.FC = () => {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
            <h1 className="text-2xl font-semibold">Page not found</h1>
            <p className="text-gray-600">The page you’re looking for doesn’t exist.</p>
        </main>
    )
}

export default NotFound