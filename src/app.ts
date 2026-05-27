import { createPost, deletePost, getPosts, updatePost } from "./api/posts";
import type { PostItem } from "./types";
import { PostCard } from "./ui/PostCard";

const postsContent = document.querySelector("#posts-content") as HTMLDivElement
const addNewBtn = document.querySelector("#add-new-btn") as HTMLButtonElement

const modal = document.querySelector("#post-modal") as HTMLDivElement
const modalTitle = document.querySelector("#modal-title") as HTMLHeadingElement
const modalCloseBtn = document.querySelector("#modal-close-btn") as HTMLButtonElement
const modalCancelBtn = document.querySelector("#modal-cancel-btn") as HTMLButtonElement
const modalSubmitBtn = document.querySelector("#modal-submit-btn") as HTMLButtonElement
const form = document.querySelector("#post-form") as HTMLFormElement
const titleInput = document.querySelector("#post-title-input") as HTMLInputElement
const descriptionInput = document.querySelector("#post-description-input") as HTMLTextAreaElement
const imageInput = document.querySelector("#post-image-input") as HTMLInputElement
const imageHint = document.querySelector("#image-hint") as HTMLSpanElement
const imagePreviewWrapper = document.querySelector("#image-preview-wrapper") as HTMLDivElement
const imagePreview = document.querySelector("#image-preview") as HTMLImageElement
const descCount = document.querySelector("#desc-count") as HTMLSpanElement
const formError = document.querySelector("#form-error") as HTMLDivElement

const confirmModal = document.querySelector("#confirm-modal") as HTMLDivElement
const confirmMessage = document.querySelector("#confirm-message") as HTMLParagraphElement
const confirmCloseBtn = document.querySelector("#confirm-close-btn") as HTMLButtonElement
const confirmCancelBtn = document.querySelector("#confirm-cancel-btn") as HTMLButtonElement
const confirmAcceptBtn = document.querySelector("#confirm-accept-btn") as HTMLButtonElement

const DESCRIPTION_MAX = 2000

type ModalMode = { kind: "create" } | { kind: "update", post: PostItem }

let posts: PostItem[] = []
let mode: ModalMode = { kind: "create" }
let confirmResolver: ((value: boolean) => void) | null = null

function showLoading() {
    postsContent.innerHTML = `<div class="state-msg state-loading">Loading...</div>`
}

function showError(message: string) {
    postsContent.innerHTML = `<div class="state-msg state-error">${message}</div>`
}

function showEmpty() {
    postsContent.innerHTML = `<div class="state-msg state-empty">No posts available</div>`
}

function renderPosts(items: PostItem[]) {
    if (items.length === 0) {
        showEmpty()
        return
    }
    postsContent.innerHTML = items.map(PostCard).join("")
}

function setFormError(message: string | null) {
    if (!message) {
        formError.hidden = true
        formError.textContent = ""
        return
    }
    formError.hidden = false
    formError.textContent = message
}

function resetForm() {
    form.reset()
    descCount.textContent = "0"
    imagePreviewWrapper.hidden = true
    imagePreview.src = ""
    setFormError(null)
}

function openModal(nextMode: ModalMode) {
    mode = nextMode
    resetForm()

    if (nextMode.kind === "create") {
        modalTitle.textContent = "New Post"
        modalSubmitBtn.textContent = "Save"
        imageHint.textContent = "(required)"
    } else {
        const { post } = nextMode
        modalTitle.textContent = "Edit Post"
        modalSubmitBtn.textContent = "Update"
        imageHint.textContent = "(optional — to replace)"
        titleInput.value = post.title
        descriptionInput.value = post.description ?? ""
        descCount.textContent = String((post.description ?? "").length)
        imagePreview.src = post.imageUrl
        imagePreviewWrapper.hidden = false
    }

    modal.classList.add("is-open")
    modal.setAttribute("aria-hidden", "false")
    titleInput.focus()
}

function closeModal() {
    modal.classList.remove("is-open")
    modal.setAttribute("aria-hidden", "true")
    resetForm()
}

function handleDescriptionInput() {
    descCount.textContent = String(descriptionInput.value.length)
}

function handleImageChange() {
    const file = imageInput.files?.[0]
    if (!file) {
        if (mode.kind === "update") {
            imagePreview.src = mode.post.imageUrl
            imagePreviewWrapper.hidden = false
        } else {
            imagePreviewWrapper.hidden = true
            imagePreview.src = ""
        }
        return
    }
    const url = URL.createObjectURL(file)
    imagePreview.src = url
    imagePreviewWrapper.hidden = false
}

async function handleSubmit(e: Event) {
    e.preventDefault()

    const title = titleInput.value.trim()
    const description = descriptionInput.value.trim()
    const file = imageInput.files?.[0] ?? null

    if (!title) {
        setFormError("Title is required")
        return
    }
    if (!description) {
        setFormError("Description is required")
        return
    }
    if (description.length > DESCRIPTION_MAX) {
        setFormError(`Description must not exceed ${DESCRIPTION_MAX} characters`)
        return
    }
    if (mode.kind === "create" && !file) {
        setFormError("Image is required")
        return
    }

    setFormError(null)
    const originalText = modalSubmitBtn.textContent
    modalSubmitBtn.disabled = true
    modalSubmitBtn.textContent = "Loading..."

    try {
        if (mode.kind === "create") {
            const newPost = await createPost(title, description, file as File)
            posts = [newPost, ...posts]
        } else {
            const updated = await updatePost(mode.post.id, title, description, file)
            posts = posts.map(p => p.id === updated.id ? updated : p)
        }
        renderPosts(posts)
        closeModal()
    } catch (err) {
        console.log(err)
        setFormError(mode.kind === "create"
            ? "Failed to create post"
            : "Failed to update post")
    } finally {
        modalSubmitBtn.disabled = false
        modalSubmitBtn.textContent = originalText
    }
}

function openConfirm(message: string): Promise<boolean> {
    confirmMessage.textContent = message
    confirmModal.classList.add("is-open")
    confirmModal.setAttribute("aria-hidden", "false")
    confirmAcceptBtn.focus()
    return new Promise<boolean>(resolve => {
        confirmResolver = resolve
    })
}

function resolveConfirm(value: boolean) {
    confirmModal.classList.remove("is-open")
    confirmModal.setAttribute("aria-hidden", "true")
    confirmAcceptBtn.disabled = false
    confirmAcceptBtn.textContent = "Delete"
    if (confirmResolver) {
        const resolver = confirmResolver
        confirmResolver = null
        resolver(value)
    }
}

async function handleDeletePost(id: string, btn: HTMLButtonElement) {
    const accepted = await openConfirm("Are you sure you want to delete this post? This action cannot be undone.")
    if (!accepted) return

    const originalText = btn.textContent
    btn.disabled = true
    btn.textContent = "..."
    try {
        await deletePost(id)
        posts = posts.filter(p => p.id !== id)
        renderPosts(posts)
    } catch (err) {
        console.log(err)
        alert("Failed to delete post")
        btn.disabled = false
        btn.textContent = originalText
    }
}

function handlePostsClick(e: Event) {
    const target = e.target as HTMLElement
    const btn = target.closest("button") as HTMLButtonElement | null
    if (!btn) return

    const action = btn.dataset.action
    const id = btn.dataset.id
    if (!id) return

    if (action === "delete") {
        handleDeletePost(id, btn)
    } else if (action === "update") {
        const post = posts.find(p => p.id === id)
        if (post) openModal({ kind: "update", post })
    }
}

function handleOverlayClick(e: MouseEvent) {
    if (e.target === modal) closeModal()
}

function handleConfirmOverlayClick(e: MouseEvent) {
    if (e.target === confirmModal) resolveConfirm(false)
}

function handleEscape(e: KeyboardEvent) {
    if (e.key !== "Escape") return
    if (confirmModal.classList.contains("is-open")) {
        resolveConfirm(false)
    } else if (modal.classList.contains("is-open")) {
        closeModal()
    }
}

export async function startApp() {
    addNewBtn.addEventListener("click", () => openModal({ kind: "create" }))
    modalCloseBtn.addEventListener("click", closeModal)
    modalCancelBtn.addEventListener("click", closeModal)
    modal.addEventListener("click", handleOverlayClick)
    document.addEventListener("keydown", handleEscape)
    form.addEventListener("submit", handleSubmit)
    descriptionInput.addEventListener("input", handleDescriptionInput)
    imageInput.addEventListener("change", handleImageChange)
    postsContent.addEventListener("click", handlePostsClick)
    confirmCloseBtn.addEventListener("click", () => resolveConfirm(false))
    confirmCancelBtn.addEventListener("click", () => resolveConfirm(false))
    confirmAcceptBtn.addEventListener("click", () => resolveConfirm(true))
    confirmModal.addEventListener("click", handleConfirmOverlayClick)

    showLoading()
    try {
        posts = await getPosts()
        renderPosts(posts)
    } catch (err) {
        console.log(err)
        showError("Failed to load posts")
    }
}
