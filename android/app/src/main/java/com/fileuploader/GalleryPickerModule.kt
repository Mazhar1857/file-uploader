package com.fileuploader

import android.content.Intent
import android.provider.MediaStore
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ActivityEventListener
import com.facebook.react.bridge.BaseActivityEventListener
import android.app.Activity
import android.net.Uri
import java.io.File
import java.io.FileOutputStream
import java.io.InputStream
import android.os.Environment
import android.content.ContentResolver
import android.provider.OpenableColumns
import android.database.Cursor
import androidx.core.content.FileProvider
import android.webkit.MimeTypeMap

class GalleryPickerModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private var galleryPromise: Promise? = null
    private val GALLERY_REQUEST_CODE = 1001

    private val activityEventListener = object : BaseActivityEventListener() {
        override fun onActivityResult(activity: Activity?, requestCode: Int, resultCode: Int, intent: Intent?) {
            if (requestCode == GALLERY_REQUEST_CODE) {
                if (resultCode == Activity.RESULT_OK && intent != null) {
                    try {
                        // Handle single file selection
                        val singleUri = intent.data
                        if (singleUri != null) {
                            copyFileToAppStorage(singleUri, galleryPromise)
                            return
                        }

                        // Handle multiple file selection
                        val clipData = intent.clipData
                        if (clipData != null && clipData.itemCount > 0) {
                            // For now, just take the first file
                            val firstUri = clipData.getItemAt(0).uri
                            copyFileToAppStorage(firstUri, galleryPromise)
                            return
                        }

                        // If we get here, no file was actually selected
                        galleryPromise?.reject("NO_FILE", "No file was selected from gallery")
                        galleryPromise = null
                    } catch (e: Exception) {
                        galleryPromise?.reject("RESULT_ERROR", "Error processing gallery result: ${e.message}")
                        galleryPromise = null
                    }
                } else {
                    galleryPromise?.reject("CANCELLED", "User cancelled gallery picker")
                    galleryPromise = null
                }
            }
        }
    }

    private fun getFileName(uri: Uri): String? {
        var result: String? = null
        if (uri.scheme == "content") {
            val cursor: Cursor? = reactApplicationContext.contentResolver.query(uri, null, null, null, null)
            cursor?.use {
                if (it.moveToFirst()) {
                    val nameIndex = it.getColumnIndex(OpenableColumns.DISPLAY_NAME)
                    if (nameIndex >= 0) {
                        result = it.getString(nameIndex)
                    }
                }
            }
        }
        if (result == null) {
            result = uri.path
            val cut = result?.lastIndexOf('/')
            if (cut != -1) {
                result = result?.substring(cut?.plus(1) ?: 0)
            }
        }
        return result
    }

    private fun copyFileToAppStorage(sourceUri: Uri, promise: Promise?) {
        try {
            val contentResolver = reactApplicationContext.contentResolver
            val inputStream: InputStream? = contentResolver.openInputStream(sourceUri)

            if (inputStream == null) {
                promise?.reject("FILE_ERROR", "Cannot access file")
                galleryPromise = null
                return
            }

            // Create app's files directory
            val appDir = File(reactApplicationContext.filesDir, "uploaded_files")
            if (!appDir.exists()) {
                appDir.mkdirs()
            }

            // Get original filename and extension
            val originalFileName = getFileName(sourceUri) ?: "file"
            val timestamp = System.currentTimeMillis()
            val extension = originalFileName.substringAfterLast('.', "")
            val fileName = if (extension.isNotEmpty()) {
                "file_${timestamp}.${extension}"
            } else {
                "file_$timestamp"
            }

            val outputFile = File(appDir, fileName)

            // Copy file
            val outputStream = FileOutputStream(outputFile)
            inputStream.copyTo(outputStream)
            inputStream.close()
            outputStream.close()

            // Return file info as JSON with both URI and filename
            promise?.resolve(com.facebook.react.bridge.Arguments.createMap().apply {
                putString("uri", "file://${outputFile.absolutePath}")
                putString("fileName", fileName)
                putString("originalFileName", originalFileName)
                putDouble("size", outputFile.length().toDouble())
                putString("extension", extension)
            })
            galleryPromise = null

        } catch (e: Exception) {
            promise?.reject("COPY_ERROR", "Failed to copy file: ${e.message}")
            galleryPromise = null
        }
    }

    init {
        reactContext.addActivityEventListener(activityEventListener)
    }

    override fun getName(): String {
        return "GalleryPicker"
    }

    @ReactMethod
    fun openPhoneGallery(promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }

        galleryPromise = promise

        try {
            // Use a simpler approach that works reliably across Android versions
            val intent = Intent(Intent.ACTION_GET_CONTENT)
            intent.type = "*/*"
            intent.addCategory(Intent.CATEGORY_OPENABLE)

            // Allow multiple mime types
            val mimeTypes = arrayOf("image/*", "video/*", "audio/*", "application/*")
            intent.putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes)

            // Allow single file selection (more reliable)
            intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, false)

            val chooserIntent = Intent.createChooser(intent, "Select File")
            activity.startActivityForResult(chooserIntent, GALLERY_REQUEST_CODE)
        } catch (e: Exception) {
            promise.reject("GALLERY_ERROR", "Failed to open gallery: ${e.message}")
        }
    }

    @ReactMethod
    fun openGallery(promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }

        galleryPromise = promise

        try {
            val intent = Intent(Intent.ACTION_PICK, MediaStore.Images.Media.EXTERNAL_CONTENT_URI)
            intent.type = "image/*"
            activity.startActivityForResult(intent, GALLERY_REQUEST_CODE)
        } catch (e: Exception) {
            promise.reject("GALLERY_ERROR", "Failed to open gallery: ${e.message}")
        }
    }

    @ReactMethod
    fun openVideoGallery(promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }

        galleryPromise = promise

        try {
            val intent = Intent(Intent.ACTION_PICK, MediaStore.Video.Media.EXTERNAL_CONTENT_URI)
            intent.type = "video/*"
            activity.startActivityForResult(intent, GALLERY_REQUEST_CODE)
        } catch (e: Exception) {
            promise.reject("GALLERY_ERROR", "Failed to open gallery: ${e.message}")
        }
    }

    @ReactMethod
    fun openFilePicker(promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }

        galleryPromise = promise

        try {
            val intent = Intent(Intent.ACTION_GET_CONTENT)
            intent.type = "*/*"
            intent.addCategory(Intent.CATEGORY_OPENABLE)
            activity.startActivityForResult(Intent.createChooser(intent, "Select File"), GALLERY_REQUEST_CODE)
        } catch (e: Exception) {
            promise.reject("GALLERY_ERROR", "Failed to open file picker: ${e.message}")
        }
    }

    @ReactMethod
    fun openFile(filePath: String, promise: Promise) {
        val activity = currentActivity
        if (activity == null) {
            promise.reject("NO_ACTIVITY", "Activity doesn't exist")
            return
        }

        try {
            val file = File(filePath.replace("file://", ""))

            if (!file.exists()) {
                promise.reject("FILE_NOT_FOUND", "File does not exist: ${file.absolutePath}")
                return
            }

            // Get FileProvider URI
            val fileUri: Uri = FileProvider.getUriForFile(
                reactApplicationContext,
                "${reactApplicationContext.packageName}.fileprovider",
                file
            )

            // Get MIME type
            val mimeType = getMimeTypeFromFile(file.name) ?: "*/*"

            // Create intent to view the file
            val intent = Intent(Intent.ACTION_VIEW)
            intent.setDataAndType(fileUri, mimeType)
            intent.flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION

            // Check if there's an app that can handle this intent
            if (intent.resolveActivity(reactApplicationContext.packageManager) != null) {
                activity.startActivity(intent)
                promise.resolve("File opened successfully")
            } else {
                promise.reject("NO_APP", "No application found to open this file type")
            }

        } catch (e: Exception) {
            promise.reject("OPEN_ERROR", "Failed to open file: ${e.message}")
        }
    }

    private fun getMimeTypeFromFile(fileName: String): String? {
        val extension = fileName.substringAfterLast('.', "").lowercase()
        return when (extension) {
            "jpg", "jpeg" -> "image/jpeg"
            "png" -> "image/png"
            "gif" -> "image/gif"
            "webp" -> "image/webp"
            "mp4" -> "video/mp4"
            "avi" -> "video/avi"
            "mov" -> "video/quicktime"
            "mkv" -> "video/x-matroska"
            "mp3" -> "audio/mpeg"
            "wav" -> "audio/wav"
            "pdf" -> "application/pdf"
            "txt" -> "text/plain"
            else -> MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension)
        }
    }
}