import type { ApiResponse, PostItem } from "../types";
import { apiClient } from "./api";

export async function getPosts(): Promise<PostItem[]> {
    const { data } = await apiClient.get<ApiResponse<PostItem[]>>("/posts")
    return data.data
}

export async function createPost(title: string, description: string, image: File): Promise<PostItem> {
    const formData = new FormData()
    formData.append("title", title)
    formData.append("description", description)
    formData.append("image", image)

    const { data } = await apiClient.post<ApiResponse<PostItem>>("/posts", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    })
    return data.data
}

export async function updatePost(id: string, title: string, description: string, image: File | null): Promise<PostItem> {
    const formData = new FormData()
    formData.append("title", title)
    formData.append("description", description)
    if (image) {
        formData.append("image", image)
    }

    const { data } = await apiClient.patch<ApiResponse<PostItem>>(`/posts/${id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
    })
    return data.data
}

export async function deletePost(id: string): Promise<void> {
    await apiClient.delete(`/posts/${id}`)
}
