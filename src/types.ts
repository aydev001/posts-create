export interface PostItem {
    id: string,
    title: string,
    description: string,
    imageUrl: string,
    imagePublicId: string,
    createdAt: string,
    updatedAt: string,
}

export interface ApiResponse<T> {
    data: T,
    meta: {
        limit: number,
        page: number,
        pages: number,
        total: number
    }
    success: boolean
}
