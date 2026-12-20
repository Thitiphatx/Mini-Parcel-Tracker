import type React from 'react'
import CreateParcelModal from './components/CreateParcelModal'
import ParcelTable from './components/ParcelTable'

const Home: React.FC = () => {
    return (
        <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
            <header className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Parcel tracker</h1>
                    <p className="mt-1 text-sm text-muted-foreground">View the latest parcels and their delivery status.</p>
                </div>
                <CreateParcelModal />
            </header>
            <ParcelTable />
        </main>
    )
}

export default Home
