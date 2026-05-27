import axios from "axios"

export const apiClient = axios.create({
    baseURL : "https://posts-db-node.onrender.com/api"
})