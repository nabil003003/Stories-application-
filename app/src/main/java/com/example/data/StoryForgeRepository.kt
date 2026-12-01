package com.example.data

import com.example.model.CharacterDef
import com.example.model.StoryLine
import com.example.model.StoryProject
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.withContext
import java.util.UUID

class StoryForgeRepository(private val database: StoryForgeDatabase) {
    private val storyDao = database.storyDao()
    private val projectDao = database.projectDao()
    private val lineDao = database.storyLineDao()
    private val characterDao = database.characterDao()

    val allStories: Flow<List<com.example.model.StoryEntity>> = storyDao.getAllStories()
    val allProjects: Flow<List<StoryProject>> = projectDao.getAllProjects()

    suspend fun getStory(id: String): com.example.model.StoryEntity? = withContext(Dispatchers.IO) {
        storyDao.getStoryById(id)
    }

    suspend fun saveStory(story: com.example.model.StoryEntity) = withContext(Dispatchers.IO) {
        storyDao.insertStory(story.copy(updatedAt = System.currentTimeMillis()))
    }

    suspend fun deleteStory(id: String) = withContext(Dispatchers.IO) {
        storyDao.deleteStoryById(id)
    }

    suspend fun getProject(id: String): StoryProject? = withContext(Dispatchers.IO) {
        projectDao.getProjectById(id)
    }

    fun getLines(projectId: String): Flow<List<StoryLine>> = lineDao.getLinesForProject(projectId)

    fun getCharacters(projectId: String): Flow<List<CharacterDef>> =
        characterDao.getCharactersForProject(projectId)

    suspend fun getLinesSync(projectId: String): List<StoryLine> = withContext(Dispatchers.IO) {
        lineDao.getLinesForProjectSync(projectId)
    }

    suspend fun getCharactersSync(projectId: String): List<CharacterDef> =
        withContext(Dispatchers.IO) {
            characterDao.getCharactersForProjectSync(projectId)
        }

    suspend fun saveFullProject(
        project: StoryProject,
        lines: List<StoryLine>,
        characters: List<CharacterDef>
    ) = withContext(Dispatchers.IO) {
        val updatedTime = System.currentTimeMillis()
        projectDao.insertProject(project.copy(updatedAt = updatedTime))
        lineDao.deleteAllLinesForProject(project.id)
        lineDao.insertLines(lines.mapIndexed { idx, line -> line.copy(projectId = project.id, orderIndex = idx) })
        characterDao.deleteAllCharactersForProject(project.id)
        characterDao.insertCharacters(characters.map { it.copy(projectId = project.id) })

        // Synchronize into the unified StoryEntity table with asset file paths
        val fullContent = lines.joinToString("\n\n") { line ->
            "${line.speaker}: ${line.text}"
        }
        val storyEntity = com.example.model.StoryEntity(
            id = project.id,
            title = project.title,
            content = fullContent,
            synopsis = project.synopsis,
            language = project.language,
            storyMode = project.storyMode,
            audioFilePath = project.audioFilePath,
            musicTrackPath = project.backgroundTrack,
            videoAssetPath = project.videoAssetPath,
            videoAspectRatio = project.videoAspectRatio,
            musicVolume = project.musicVolume,
            createdAt = project.createdAt,
            updatedAt = updatedTime
        )
        storyDao.insertStory(storyEntity)
    }

    suspend fun deleteProject(projectId: String) = withContext(Dispatchers.IO) {
        storyDao.deleteStoryById(projectId)
        lineDao.deleteAllLinesForProject(projectId)
        characterDao.deleteAllCharactersForProject(projectId)
        projectDao.deleteProjectById(projectId)
    }

    suspend fun createInitialSeedProjectIfEmpty(): StoryProject = withContext(Dispatchers.IO) {
        val existing = projectDao.getProjectById("default-seed-proj")
        if (existing != null) return@withContext existing

        val defaultProject = StoryProject(
            id = "default-seed-proj",
            title = "The Celestial Horizon",
            synopsis = "A cinematic narrative story under the expanse of the starry night sky.",
            language = "en",
            storyMode = "story",
            backgroundTrack = "beethoven_moonlight.ogg",
            musicVolume = 30,
            videoAspectRatio = "9:16",
            createdAt = System.currentTimeMillis(),
            updatedAt = System.currentTimeMillis()
        )

        val defaultCharacter = CharacterDef(
            id = "c-seed-narrator",
            projectId = defaultProject.id,
            name = "Christopher (Narrator)",
            role = "Lead Narrator",
            voice = "en-US-ChristopherNeural",
            language = "en",
            pitch = 1.0f,
            speed = 1.0f,
            style = "Cinematic"
        )

        val defaultLines = listOf(
            StoryLine(
                id = "line-seed-1",
                projectId = defaultProject.id,
                speaker = "Christopher (Narrator)",
                voice = "en-US-ChristopherNeural",
                language = "en",
                text = "The journey began under the quiet expanse of the starry night sky.",
                mood = "Cinematic",
                cameraShot = "close-up",
                visualCue = "Opening wide celestial starry night",
                videoId = "vid-nature-02",
                orderIndex = 0
            ),
            StoryLine(
                id = "line-seed-2",
                projectId = defaultProject.id,
                speaker = "Christopher (Narrator)",
                voice = "en-US-ChristopherNeural",
                language = "en",
                text = "Across golden desert dunes, ancient echoes whispered tales of courage and destiny.",
                mood = "Suspense",
                cameraShot = "medium",
                visualCue = "Golden desert dunes panorama",
                videoId = "vid-war-02",
                orderIndex = 1
            ),
            StoryLine(
                id = "line-seed-3",
                projectId = defaultProject.id,
                speaker = "Christopher (Narrator)",
                voice = "en-US-ChristopherNeural",
                language = "en",
                text = "Every shadow carried a secret waiting to be uncovered before the dawn.",
                mood = "Epic",
                cameraShot = "two-shot",
                visualCue = "Atmospheric sunrise horizon",
                videoId = "vid-nature-01",
                orderIndex = 2
            )
        )

        projectDao.insertProject(defaultProject)
        characterDao.insertCharacter(defaultCharacter)
        lineDao.insertLines(defaultLines)

        defaultProject
    }
}
