import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { apiClient } from '@/lib/axios'
import type { Parcel, ParcelItem } from '@/types/parcel'
import type { ApiResponse, Page } from '@/types/response'
import type React from 'react'
import { useCallback, useEffect, useState } from 'react'
import type { ParcelQuery } from '../interface'
import ParcelTableData from './ParcelTableData'
import ParcelTableFilter from './ParcelTableFilter'

const ParcelTable: React.FC = () => {
    const [parcelList, setParcelList] = useState<Parcel[]>([])
    const [isLoading, setIsLoading] = useState(true)
    const [isError, setIsError] = useState<boolean>(false)
    const [query, setQuery] = useState<ParcelQuery>({
        page: 1, size: 10, sort_by: 'created_at', sort_order: 'desc',
    })
    const [pageInfo, setPageInfo] = useState({ total: 0, total_pages: 0 })
    const [requestAttempt, setRequestAttempt] = useState(0)

    const handleRetry = useCallback(() => {
        setIsLoading(true)
        setRequestAttempt((attempt) => attempt + 1)
    }, [])

    useEffect(() => {
        const controller = new AbortController()
        const timer = setTimeout(async () => {
            setIsLoading(true)
            setIsError(false)
            try {
                const { data } = await apiClient.get<ApiResponse<Page<ParcelItem>>>('/parcels', {
                    params: { ...query },
                    signal: controller.signal
                })
                if (data.success) {
                    const { items, total, total_pages } = data.data
                    setParcelList(items)
                    setPageInfo({ total, total_pages })
                } else setIsError(true)
            } catch {
                if (!controller.signal.aborted) setIsError(true)
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false)
                }
            }
        }, 300)
        return () => {
            clearTimeout(timer)
            controller.abort()
        }
    }, [query, requestAttempt])

    return (
        <section className="mt-8 rounded-lg border" aria-label="Parcels">
            <ParcelTableFilter isLoading={isLoading} onApply={(options) => {
                setIsLoading(true)
                setQuery((current) => ({ ...options, page: 1, size: current.size }))
            }} />
            <ParcelTableData parcels={parcelList} isLoading={isLoading} isError={isError} onRetry={handleRetry} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t p-4 text-sm">
                <div className="flex items-center gap-2">
                    <span id="rows-per-page">Rows per page</span>
                    <Select disabled={isLoading} value={String(query.size)} onValueChange={(value) => {
                        if (!value) return
                        setIsLoading(true)
                        setQuery((current) => ({ ...current, page: 1, size: Number(value) }))
                    }}>
                        <SelectTrigger aria-labelledby="rows-per-page"><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                {[10, 25, 50, 100].map((size) => <SelectItem key={size} value={String(size)}>{size}</SelectItem>)}
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>
                <span>Page {query.page} of {Math.max(1, pageInfo.total_pages)} · {pageInfo.total} parcels</span>
                <div className="flex gap-2">
                    <Button variant="outline" disabled={isLoading || query.page <= 1} onClick={() => {
                        setIsLoading(true)
                        setQuery((current) => ({ ...current, page: current.page - 1 }))
                    }}>Previous</Button>
                    <Button variant="outline" disabled={isLoading || query.page >= pageInfo.total_pages} onClick={() => {
                        setIsLoading(true)
                        setQuery((current) => ({ ...current, page: current.page + 1 }))
                    }}>Next</Button>
                </div>
            </div>
        </section>
    )
}

export default ParcelTable
