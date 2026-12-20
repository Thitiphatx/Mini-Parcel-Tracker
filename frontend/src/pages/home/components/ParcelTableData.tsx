import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime, getParcelStatusBadge } from '@/utils/formatter'
import type React from 'react'
import { Link } from 'react-router'
import type { IParcelTableDataProps } from '../interface'
import { Button } from '@/components/ui/button'

const ParcelTableData: React.FC<IParcelTableDataProps> = ({ parcels, isLoading, isError, onRetry }) => {
    return (
        <div className="overflow-x-auto border-t">
            <Table aria-label="Parcels" aria-busy={isLoading}>
                <TableHeader>
                    <TableRow>
                        <TableHead scope="col" className='w-32'>Tracking number</TableHead>
                        <TableHead scope="col" className='w-48'>Sender</TableHead>
                        <TableHead scope="col" className='w-48'>Receiver</TableHead>
                        <TableHead scope="col" className='w-32'>Destination</TableHead>
                        <TableHead scope="col" className='w-32'>Status</TableHead>
                        <TableHead scope="col" className='w-32'>Created</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {isLoading ? (
                        Array.from({ length: 5 }).map((_, index) => (
                            <TableRow key={index}>
                                {Array.from({ length: 6 }).map((_, cellIndex) => (
                                    <TableCell key={cellIndex}><Skeleton className="h-4 w-full min-w-16" /></TableCell>
                                ))}
                            </TableRow>
                        ))
                    ) : isError ? (
                        <TableRow>
                            <TableCell colSpan={6} className="py-8 text-center">
                                <div role="alert" className="flex flex-col items-center gap-3">
                                    <p className="text-destructive">Unable to load parcels.</p>
                                    <Button variant="outline" onClick={onRetry}>Try again</Button>
                                </div>
                            </TableCell>
                        </TableRow>
                    ) : parcels.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No parcels found.</TableCell>
                        </TableRow>
                    ) : (parcels.map((parcel) => (
                        <TableRow key={parcel.id}>
                            <TableCell>
                                <Link to={`/parcel/${parcel.id}`} className="font-medium text-primary underline-offset-4 hover:underline focus-visible:underline">
                                    {parcel.tracking_number}
                                </Link>
                            </TableCell>
                            <TableCell>{parcel.sender_name}</TableCell>
                            <TableCell>{parcel.receiver_name}</TableCell>
                            <TableCell>{parcel.destination}</TableCell>
                            <TableCell>{getParcelStatusBadge(parcel.status)}</TableCell>
                            <TableCell>{formatDateTime(new Date(parcel.created_at))}</TableCell>
                        </TableRow>
                    )))}
                </TableBody>
            </Table>
        </div>
    )
}

export default ParcelTableData
