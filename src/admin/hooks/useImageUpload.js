import { useState } from "react";
import toast from "react-hot-toast";
import { getTokens } from "./useToken";
import { API_BASE_URL } from "@/admin/config/api";
import { decodeJWT } from "@/admin/utils/jwt-decoder";

/**
 * Custom hook for uploading images to backend server
 * @returns {Object} { uploadImage, isUploading, error }
 */
const useImageUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Upload image to backend server
   * @param {File} file - The image file to upload
   * @returns {Promise<string|null>} The image URL or null if upload fails
   */
  const uploadImage = async (file) => {
    if (!file) {
      return null;
    }

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      setError("Invalid file type");
      return null;
    }

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast.error("Image size must be less than 10MB");
      setError("File too large");
      return null;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Create FormData with file
      const formData = new FormData();
      formData.append("file", file);

      // Get auth token and companyId
      const { accessToken } = getTokens();
      let companyId = null;
      if (accessToken) {
        try {
          const { payload } = decodeJWT(accessToken);
          companyId = payload?.companyId;
        } catch (e) {}
      }

      const headers = {};
      if (accessToken) {
        headers["Authorization"] = `Bearer ${accessToken}`;
      }
      if (companyId) {
        headers["x-company-id"] = companyId;
      }

      // Try uploading to backend /media/upload endpoint first
      let response = await fetch(
        `${API_BASE_URL}/media/upload${companyId ? `?companyId=${companyId}` : ""}`,
        {
          method: "POST",
          headers,
          body: formData,
        }
      );

      // Fallback to /upload/image if /media/upload endpoint is 404
      if (response.status === 404) {
        response = await fetch(`${API_BASE_URL}/upload/image`, {
          method: "POST",
          headers,
          body: formData,
        });
      }

      let resData;
      try {
        resData = await response.json();
      } catch (e) {
        resData = { message: response.statusText };
      }

      if (!response.ok) {
        const errorMessage =
          resData?.message ||
          resData?.error ||
          `Upload failed: ${response.status} ${response.statusText}`;
        throw new Error(errorMessage);
      }

      let uploadedUrl = resData?.url || resData?.data?.url;
      if (uploadedUrl) {
        if (uploadedUrl.startsWith("/")) {
          uploadedUrl = `${API_BASE_URL}${uploadedUrl}`;
        }
        toast.success(resData.message || "Image uploaded successfully");
        return uploadedUrl;
      } else {
        throw new Error(resData?.message || resData?.error || "Upload failed");
      }
    } catch (err) {
      const errorMessage = err.message || "Failed to upload image";
      console.error("Image upload error:", err);
      toast.error(errorMessage);
      setError(errorMessage);
      return null;
    } finally {
      setIsUploading(false);
    }
  };

  return {
    uploadImage,
    isUploading,
    error,
  };
};

export default useImageUpload;

