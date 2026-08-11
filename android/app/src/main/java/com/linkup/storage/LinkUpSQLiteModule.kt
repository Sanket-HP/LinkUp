package com.linkup.storage

import android.database.Cursor
import android.database.sqlite.SQLiteDatabase
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import com.facebook.react.bridge.ReadableType
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import java.io.File

class LinkUpSQLiteModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    private var database: SQLiteDatabase? = null
    private var dbFile: File? = null

    override fun getName(): String {
        return "LinkUpSQLiteModule"
    }

    @ReactMethod
    fun openDatabase(dbName: String, promise: Promise) {
        try {
            val baseDir = File(reactApplicationContext.filesDir, "LinkUp/database")
            if (!baseDir.exists()) {
                baseDir.mkdirs()
            }
            val targetFile = File(baseDir, dbName)
            dbFile = targetFile
            database = SQLiteDatabase.openOrCreateDatabase(targetFile, null)

            val res: WritableMap = Arguments.createMap()
            res.putString("path", targetFile.absolutePath)
            res.putBoolean("ready", true)
            promise.resolve(res)
        } catch (e: Exception) {
            promise.reject("SQLITE_OPEN_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun executeSql(sql: String, params: ReadableArray, promise: Promise) {
        try {
            val db = database
            if (db == null || !db.isOpen) {
                promise.reject("SQLITE_CLOSED", "Database is not open")
                return
            }

            val trimmedSql = sql.trim()
            val isSelect = trimmedSql.startsWith("select", ignoreCase = true) || trimmedSql.startsWith("pragma", ignoreCase = true)

            val bindArgs = arrayOfNulls<String>(params.size())
            for (i in 0 until params.size()) {
                when (params.getType(i)) {
                    ReadableType.Null -> bindArgs[i] = null
                    ReadableType.Boolean -> bindArgs[i] = if (params.getBoolean(i)) "1" else "0"
                    ReadableType.Number -> bindArgs[i] = params.getDouble(i).toString()
                    ReadableType.String -> bindArgs[i] = params.getString(i)
                    else -> bindArgs[i] = params.getString(i)
                }
            }

            if (isSelect) {
                val cursor: Cursor = db.rawQuery(sql, bindArgs)
                val rows: WritableArray = Arguments.createArray()
                val colCount = cursor.columnCount
                val colNames = cursor.columnNames

                while (cursor.moveToNext()) {
                    val rowMap: WritableMap = Arguments.createMap()
                    for (i in 0 until colCount) {
                        val name = colNames[i]
                        when (cursor.getType(i)) {
                            Cursor.FIELD_TYPE_NULL -> rowMap.putNull(name)
                            Cursor.FIELD_TYPE_INTEGER -> rowMap.putDouble(name, cursor.getLong(i).toDouble())
                            Cursor.FIELD_TYPE_FLOAT -> rowMap.putDouble(name, cursor.getDouble(i))
                            Cursor.FIELD_TYPE_STRING -> rowMap.putString(name, cursor.getString(i))
                            Cursor.FIELD_TYPE_BLOB -> rowMap.putString(name, cursor.getString(i))
                            else -> rowMap.putString(name, cursor.getString(i))
                        }
                    }
                    rows.pushMap(rowMap)
                }
                cursor.close()

                val result: WritableMap = Arguments.createMap()
                result.putArray("rows", rows)
                result.putInt("rowsAffected", 0)
                promise.resolve(result)
            } else {
                db.execSQL(sql, bindArgs as Array<Any>)
                val result: WritableMap = Arguments.createMap()
                result.putArray("rows", Arguments.createArray())
                result.putInt("rowsAffected", 1)
                promise.resolve(result)
            }
        } catch (e: Exception) {
            promise.reject("SQLITE_EXEC_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun beginTransaction(promise: Promise) {
        try {
            database?.beginTransaction()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SQLITE_TX_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun commitTransaction(promise: Promise) {
        try {
            database?.setTransactionSuccessful()
            database?.endTransaction()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SQLITE_TX_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun rollbackTransaction(promise: Promise) {
        try {
            database?.endTransaction()
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SQLITE_TX_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getDatabaseSizeBytes(promise: Promise) {
        try {
            val file = dbFile
            if (file != null && file.exists()) {
                promise.resolve(file.length().toDouble())
            } else {
                promise.resolve(0.0)
            }
        } catch (e: Exception) {
            promise.reject("SQLITE_SIZE_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun getMessagePayloadSizeBytes(promise: Promise) {
        try {
            val db = database
            if (db == null || !db.isOpen) {
                promise.resolve(0.0)
                return
            }
            val cursor = db.rawQuery("SELECT SUM(length(coalesce(text,'')) + length(coalesce(id,'')) + length(coalesce(sender_id,'')) + length(coalesce(receiver_id,''))) FROM messages", null)
            var total = 0.0
            if (cursor.moveToFirst()) {
                total = cursor.getDouble(0)
            }
            cursor.close()
            promise.resolve(total)
        } catch (e: Exception) {
            promise.resolve(0.0)
        }
    }

    @ReactMethod
    fun getConversationPayloadSizeBytes(promise: Promise) {
        try {
            val db = database
            if (db == null || !db.isOpen) {
                promise.resolve(0.0)
                return
            }
            val cursor = db.rawQuery("SELECT SUM(length(coalesce(title,'')) + length(coalesce(id,'')) + length(coalesce(peer_id,'')) + length(coalesce(last_message_preview,''))) FROM conversations", null)
            var total = 0.0
            if (cursor.moveToFirst()) {
                total = cursor.getDouble(0)
            }
            cursor.close()
            promise.resolve(total)
        } catch (e: Exception) {
            promise.resolve(0.0)
        }
    }

    @ReactMethod
    fun closeDatabase(promise: Promise) {
        try {
            database?.close()
            database = null
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SQLITE_CLOSE_ERROR", e.message, e)
        }
    }
}
