package com.example.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import com.example.model.CharacterDef
import com.example.model.StoryEntity
import com.example.model.StoryLine
import com.example.model.StoryProject

@Database(
    entities = [
        StoryEntity::class,
        StoryProject::class,
        StoryLine::class,
        CharacterDef::class
    ],
    version = 2,
    exportSchema = false
)
abstract class StoryForgeDatabase : RoomDatabase() {
    abstract fun storyDao(): StoryDao
    abstract fun projectDao(): ProjectDao
    abstract fun storyLineDao(): StoryLineDao
    abstract fun characterDao(): CharacterDao

    companion object {
        @Volatile
        private var INSTANCE: StoryForgeDatabase? = null

        fun getDatabase(context: Context): StoryForgeDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    StoryForgeDatabase::class.java,
                    "storyforge_database"
                )
                    .fallbackToDestructiveMigration()
                    .build()
                INSTANCE = instance
                instance
            }
        }
    }
}
