import type { PostItem } from "../types";

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;")
}

export function PostCard(postData: PostItem): string {
    const safeTitle = escapeHtml(postData.title)
    const safeDescription = escapeHtml(postData.description ?? "")
    const dateLabel = new Date(postData.createdAt).toLocaleString()
    return `
        <article class="post-card" data-id="${postData.id}">
          <div class="card-img-wrapper">
            <img src="${postData.imageUrl}" alt="${safeTitle}">
            <span class="post-date">${dateLabel}</span>
          </div>
          <div class="card-title-wrapper">
            <h3 class="post-title">${safeTitle}</h3>
            <p class="post-description">${safeDescription}</p>
          </div>
          <div class="card-actions-wrapper">
            <button class="btn btn-update" data-action="update" data-id="${postData.id}">Update</button>
            <button class="btn btn-delete" data-action="delete" data-id="${postData.id}">Delete</button>
          </div>
        </article>
    `
}
