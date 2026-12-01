package com.example.data

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update
import com.example.model.CharacterDef
import com.example.model.StoryEntity
import com.example.model.StoryLine
import com.example.model.StoryProject
import kotlinx.coroutines.flow.Flow

@Dao
interface StoryDao {
    @Query("SELECT * FROM stories ORDER BY updatedAt DESC")
    fun getAllStories(): Flow<List<StoryEntity>>

    @Query("SELECT * FROM stories WHERE id = :id LIMIT 1")
    suspend fun getStoryById(id: String): StoryEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertStory(story: StoryEntity)

    @Update
    suspend fun updateStory(story: StoryEntity)

    @Query("DELETE FROM stories WHERE id = :id")
    suspend fun deleteStoryById(id: String)
}

@Dao
interface ProjectDao {
    @Query("SELECT * FROM projects ORDER BY updatedAt DESC")
    fun getAllProjects(): Flow<List<StoryProject>>

    @Query("SELECT * FROM projects WHERE id = :id LIMIT 1")
    suspend fun getProjectById(id: String): StoryProject?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProject(project: StoryProject)

    @Update
    suspend fun updateProject(project: StoryProject)

    @Query("DELETE FROM projects WHERE id = :id")
    suspend fun deleteProjectById(id: String)
}

@Dao
interface StoryLineDao {
    @Query("SELECT * FROM story_lines WHERE projectId = :projectId ORDER BY orderIndex ASC")
    fun getLinesForProject(projectId: String): Flow<List<StoryLine>>

    @Query("SELECT * FROM story_lines WHERE projectId = :projectId ORDER BY orderIndex ASC")
    suspend fun getLinesForProjectSync(projectId: String): List<StoryLine>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLines(lines: List<StoryLine>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertLine(line: StoryLine)

    @Query("DELETE FROM story_lines WHERE id = :lineId")
    suspend fun deleteLineById(lineId: String)

    @Query("DELETE FROM story_lines WHERE projectId = :projectId")
    suspend fun deleteAllLinesForProject(projectId: String)
}

@Dao
interface CharacterDao {
    @Query("SELECT * FROM characters WHERE projectId = :projectId")
    fun getCharactersForProject(projectId: String): Flow<List<CharacterDef>>

    @Query("SELECT * FROM characters WHERE projectId = :projectId")
    suspend fun getCharactersForProjectSync(projectId: String): List<CharacterDef>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCharacters(characters: List<CharacterDef>)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertCharacter(character: CharacterDef)

    @Query("DELETE FROM characters WHERE id = :charId")
    suspend fun deleteCharacterById(charId: String)

    @Query("DELETE FROM characters WHERE projectId = :projectId")
    suspend fun deleteAllCharactersForProject(projectId: String)
}
