import axios from 'axios'
import { toast } from '@/components/ui/toast'
import type { ErrorResponse } from '@/types/response'

export const apiClient = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
    paramsSerializer: { indexes: null },
    headers: {
        Accept: 'application/json',
    },
})

apiClient.interceptors.response.use(
    (response) => {
        const body = response.data as Partial<ErrorResponse> | undefined
        if (body?.success === false) {
            toast.add({
                type: 'error',
                title: 'Error',
                description: body.error?.message || 'Unable to complete the request. Please try again.',
            })
        }
        return response
    },
    (error: unknown) => {
        if (!axios.isCancel(error)) {
            const message = axios.isAxiosError<ErrorResponse>(error)
                ? error.response?.data?.error?.message
                : undefined
            toast.add({
                type: 'error',
                title: 'Error',
                description: message || 'Unable to complete the request. Please try again.',
            })
        }
        return Promise.reject(error)
    },
)
