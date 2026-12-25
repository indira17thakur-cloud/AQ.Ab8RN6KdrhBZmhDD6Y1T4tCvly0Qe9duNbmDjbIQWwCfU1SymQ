import type { MentorLesson, PlatformTrack } from '../types/mentor';

export const PLATFORM_TRACKS: PlatformTrack[] = [
  {
    id: 'ios',
    name: 'iOS · Swift & SwiftUI',
    languages: 'Swift 6, SwiftUI, Observation, Xcode',
    category: 'flagship',
    summary: 'Flagship Apple track covering MVVM, @Observable state, concurrency, and Swift Testing.',
  },
  {
    id: 'android',
    name: 'Android · Kotlin & Compose',
    languages: 'Kotlin 2, Jetpack Compose, Material 3, Gradle',
    category: 'flagship',
    summary: 'Flagship Android track covering Material 3, StateFlow hoisting, and Compose UI testing.',
  },
  {
    id: 'web',
    name: 'Web · TypeScript, HTML, CSS & PHP',
    languages: 'HTML5, CSS, JS, TypeScript, PHP 8.3',
    category: 'core',
    summary: 'Type-safe frontend contracts, semantic accessibility, and modern typed PHP backends.',
  },
  {
    id: 'linux',
    name: 'Linux & Shell Scripting',
    languages: 'Bash, POSIX Shell, systemd, journalctl',
    category: 'core',
    summary: 'Idempotent automation, strict error traps, process supervision, and diagnostics.',
  },
  {
    id: 'backend',
    name: 'Systems & Enterprise Backend',
    languages: 'Rust, Go, Python, Java 21, C / C++23',
    category: 'core',
    summary: 'Concurrency, memory safety, virtual threads, and resilient service boundaries.',
  },
  {
    id: 'aiml',
    name: 'AI / ML & Mojo',
    languages: 'Mojo, SIMD, Python, PyTorch',
    category: 'core',
    summary: 'Vectorized tensor kernels in Mojo alongside reproducible Python inference pipelines.',
  },
  {
    id: 'embedded',
    name: 'Hardware & Embedded Systems',
    languages: 'ESP32, Arduino Uno, STM32, Raspberry Pi, FPGA',
    category: 'hardware',
    summary: 'Interrupt-safe firmware, FreeRTOS queues, GPIO protocols, and SystemVerilog RTL.',
  },
];

export const CURATED_LESSONS: MentorLesson[] = [
  {
    id: 'ios-swiftui-mvvm-starter',
    trackId: 'ios',
    platformLabel: 'iOS · Swift 6 & SwiftUI',
    title: 'SwiftUI MVVM Starter with Robust State Management',
    subtitle:
      'Complete Xcode starter architecture using @Observable, explicit ViewState enums, async task cancellation, and voice-friendly code comments.',
    depth: 'architecture',
    estimatedMinutes: 12,
    projectStructure: [
      'PulseNotesApp/',
      '├── PulseNotesApp.swift          # App entry point and dependency wiring',
      '├── Models/',
      '│   └── StudyTask.swift          # Immutable value model (Sendable, Codable)',
      '├── Services/',
      '│   └── TaskRepository.swift     # Protocol + async actor-safe repository',
      '├── ViewModels/',
      '│   └── TaskBoardViewModel.swift # @MainActor @Observable state machine',
      '├── Views/',
      '│   └── TaskBoardView.swift      # Declarative SwiftUI screen bound to ViewState',
      '└── Tests/',
      '    └── TaskBoardTests.swift     # Swift Testing (@Test) suite for state transitions',
    ],
    fundamentals: {
      title: 'Explicit State Modeling Over Scattered Booleans',
      summary:
        'A common SwiftUI bug occurs when separate isLoading, errorMessage, and items properties drift out of sync. Modeling screen state as a finite enum guarantees impossible states cannot happen.',
      keyPoints: [
        'Keep models as immutable value types (struct) conforming to Identifiable, Equatable, and Sendable.',
        'Use Swift Observation (@Observable) so SwiftUI only re-evaluates views reading changed properties.',
        'Annotate ViewModels with @MainActor so UI state mutations always execute safely on the main thread.',
      ],
    },
    architecture: {
      title: 'Unidirectional MVVM with Protocol-Backed Repositories',
      summary:
        'The View renders purely from ViewModel.state and forwards user intents (load, toggle, add, retry). The ViewModel delegates I/O to a Sendable repository protocol, making unit tests fast and deterministic without launching a simulator.',
      keyPoints: [
        'Use SwiftUI .task modifier for automatic structured cancellation when a view disappears.',
        'Wrap asynchronous work in explicit ViewState cases: idle, loading, loaded, and failed.',
        'Write human-readable comments explaining why each boundary exists so read-aloud narration flows like a walkthrough.',
      ],
    },
    codeExamples: [
      {
        filename: 'StudyTask.swift',
        language: 'swift',
        explanation:
          'Immutable domain model and finite ViewState enum that eliminates contradictory UI states.',
        code: `import Foundation

// Immutable value model representing a single developer study task.
// Conforms to Sendable so instances cross actor boundaries safely in Swift 6.
struct StudyTask: Identifiable, Equatable, Sendable {
    let id: UUID
    var title: String
    var trackName: String
    var isCompleted: Bool

    init(
        id: UUID = UUID(),
        title: String,
        trackName: String,
        isCompleted: Bool = false
    ) {
        self.id = id
        self.title = title
        self.trackName = trackName
        self.isCompleted = isCompleted
    }
}

// Finite state machine for the screen.
// Replacing separate booleans with an enum prevents loading and error states from overlapping.
enum TaskBoardState: Equatable, Sendable {
    case idle
    case loading
    case loaded([StudyTask])
    case failed(String)
}

// Protocol abstraction allows swapping network storage with an in-memory stub during tests.
protocol TaskRepositoryProtocol: Sendable {
    func fetchTasks() async throws -> [StudyTask]
    func saveTask(_ task: StudyTask) async throws -> [StudyTask]
    func toggleTask(id: UUID) async throws -> [StudyTask]
}

// Thread-safe in-memory store implemented as a Swift actor.
actor InMemoryTaskRepository: TaskRepositoryProtocol {
    private var storage: [StudyTask] = [
        StudyTask(title: "Review Observation macro lifecycle", trackName: "iOS", isCompleted: true),
        StudyTask(title: "Audit Swift 6 Sendable conformance", trackName: "iOS", isCompleted: false),
        StudyTask(title: "Add Swift Testing assertions", trackName: "Testing", isCompleted: false),
    ]

    func fetchTasks() async throws -> [StudyTask] {
        // Brief simulated latency so loading state transitions remain observable.
        try await Task.sleep(for: .milliseconds(150))
        return storage
    }

    func saveTask(_ task: StudyTask) async throws -> [StudyTask] {
        storage.insert(task, at: 0)
        return storage
    }

    func toggleTask(id: UUID) async throws -> [StudyTask] {
        guard let index = storage.firstIndex(where: { $0.id == id }) else {
            return storage
        }
        storage[index].isCompleted.toggle()
        return storage
    }
}`,
      },
      {
        filename: 'TaskBoardViewModel.swift',
        language: 'swift',
        explanation:
          '@Observable ViewModel isolating state transitions, validation, and optimistic error recovery on @MainActor.',
        code: `import Foundation
import Observation

// MainActor guarantees every UI state update happens safely on the main thread.
// Observable automatically tracks property reads inside SwiftUI views without @Published boilerplate.
@MainActor
@Observable
final class TaskBoardViewModel {
    // Public read access, private mutation protects state invariants from external writes.
    private(set) var state: TaskBoardState = .idle
    var draftTitle: String = ""
    var validationMessage: String?

    private let repository: TaskRepositoryProtocol

    init(repository: TaskRepositoryProtocol = InMemoryTaskRepository()) {
        self.repository = repository
    }

    // Derived metric computed directly from current loaded state.
    var completedCount: Int {
        guard case .loaded(let tasks) = state else { return 0 }
        return tasks.filter(\\.isCompleted).count
    }

    // Loads initial tasks when the screen appears.
    func loadTasks() async {
        // Avoid redundant reloads if already loading.
        if case .loading = state { return }
        state = .loading
        validationMessage = nil

        do {
            let tasks = try await repository.fetchTasks()
            state = .loaded(tasks)
        } catch is CancellationError {
            // Respect structured task cancellation without surfacing a false error banner.
            return
        } catch {
            state = .failed("Unable to load study tasks. Please try again.")
        }
    }

    // Validates user input before mutating repository state.
    func addTask() async {
        let trimmed = draftTitle.trimmingCharacters(in: .whitespacesAndNewlines)
        guard trimmed.count >= 3 else {
            validationMessage = "Enter at least 3 characters for a task title."
            return
        }

        validationMessage = nil
        let newTask = StudyTask(title: trimmed, trackName: "iOS")

        do {
            let updated = try await repository.saveTask(newTask)
            draftTitle = ""
            state = .loaded(updated)
        } catch {
            validationMessage = "Could not save task right now."
        }
    }

    // Toggles completion status for a single task row.
    func toggleTask(id: UUID) async {
        do {
            let updated = try await repository.toggleTask(id: id)
            state = .loaded(updated)
        } catch {
            validationMessage = "Failed to update task status."
        }
    }
}`,
      },
      {
        filename: 'TaskBoardView.swift',
        language: 'swift',
        explanation:
          'Clean SwiftUI screen and App entry point switching cleanly across all ViewState branches.',
        code: `import SwiftUI

@main
struct PulseNotesApp: App {
    // Instantiate the root ViewModel once at the app boundary.
    @State private var viewModel = TaskBoardViewModel()

    var body: some Scene {
        WindowGroup {
            TaskBoardView(viewModel: viewModel)
        }
    }
}

struct TaskBoardView: View {
    // Bindable enables two-way bindings like $viewModel.draftTitle with @Observable.
    @Bindable var viewModel: TaskBoardViewModel

    var body: some View {
        NavigationStack {
            Group {
                switch viewModel.state {
                case .idle, .loading:
                    ProgressView("Loading study tasks...")
                        .frame(maxWidth: .infinity, maxHeight: .infinity)

                case .failed(let message):
                    ContentUnavailableView {
                        Label("Unable to Load", systemImage: "exclamationmark.triangle")
                    } description: {
                        Text(message)
                    } actions: {
                        Button("Retry") {
                            Task { await viewModel.loadTasks() }
                        }
                        .buttonStyle(.borderedProminent)
                    }

                case .loaded(let tasks):
                    loadedContent(tasks: tasks)
                }
            }
            .navigationTitle("Study Board")
            // Structured concurrency: automatically cancelled if the user navigates away.
            .task {
                if case .idle = viewModel.state {
                    await viewModel.loadTasks()
                }
            }
        }
    }

    @ViewBuilder
    private func loadedContent(tasks: [StudyTask]) -> some View {
        List {
            Section("Add Task") {
                HStack(spacing: 12) {
                    TextField("Next Swift topic...", text: $viewModel.draftTitle)
                        .textFieldStyle(.roundedBorder)
                        .submitLabel(.done)
                        .onSubmit {
                            Task { await viewModel.addTask() }
                        }

                    Button("Add") {
                        Task { await viewModel.addTask() }
                    }
                    .buttonStyle(.borderedProminent)
                }

                if let validationMessage = viewModel.validationMessage {
                    Text(validationMessage)
                        .font(.footnote)
                        .foregroundStyle(.red)
                }
            }

            Section("Completed: \\(viewModel.completedCount) of \\(tasks.count)") {
                if tasks.isEmpty {
                    Text("No tasks yet. Add your first study goal above.")
                        .foregroundStyle(.secondary)
                } else {
                    ForEach(tasks) { task in
                        Button {
                            Task { await viewModel.toggleTask(id: task.id) }
                        } label: {
                            HStack {
                                Image(systemName: task.isCompleted ? "checkmark.circle.fill" : "circle")
                                    .foregroundStyle(task.isCompleted ? .green : .secondary)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(task.title)
                                        .strikethrough(task.isCompleted)
                                        .foregroundStyle(.primary)
                                    Text(task.trackName)
                                        .font(.caption)
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }
}

#Preview {
    TaskBoardView(viewModel: TaskBoardViewModel())
}`,
      },
      {
        filename: 'TaskBoardTests.swift',
        language: 'swift',
        explanation:
          'Fast Swift Testing unit tests verifying ViewModel state transitions without UI rendering.',
        code: `import Testing
@testable import PulseNotesApp

@MainActor
struct TaskBoardTests {
    @Test("Loading transitions from idle to loaded with initial tasks")
    func loadTasksPopulatesState() async {
        let viewModel = TaskBoardViewModel(repository: InMemoryTaskRepository())
        #expect(viewModel.state == .idle)

        await viewModel.loadTasks()

        guard case .loaded(let tasks) = viewModel.state else {
            Issue.record("Expected loaded state after fetch")
            return
        }
        #expect(tasks.count == 3)
    }

    @Test("Validation blocks short task titles before touching repository")
    func shortTitleShowsValidationError() async {
        let viewModel = TaskBoardViewModel(repository: InMemoryTaskRepository())
        await viewModel.loadTasks()

        viewModel.draftTitle = "ab"
        await viewModel.addTask()

        #expect(viewModel.validationMessage != nil)
    }
}`,
      },
    ],
    verificationSteps: [
      {
        id: 'ios-v1',
        step: 'Enable Swift 6 strict concurrency checking in Xcode Build Settings',
        commandOrAction: 'Target Build Settings -> Swift Language Version: Swift 6',
        expectedOutcome: 'Project compiles with zero Sendable or actor-isolation warnings.',
      },
      {
        id: 'ios-v2',
        step: 'Inspect live SwiftUI Preview states',
        commandOrAction: 'Press Option+Command+P in TaskBoardView.swift',
        expectedOutcome: 'Loading indicator transitions cleanly into the three seeded study tasks.',
      },
      {
        id: 'ios-v3',
        step: 'Run the Swift Testing suite',
        commandOrAction: 'xcodebuild test -scheme PulseNotesApp -destination "platform=iOS Simulator,name=iPhone 16"',
        expectedOutcome: 'TaskBoardTests pass 100% including validation and async state transitions.',
      },
    ],
    voiceScript: [
      'In StudyTask dot swift, notice how we avoid scattered booleans by defining a finite TaskBoardState enum with idle, loading, loaded, and failed cases.',
      'Next, in TaskBoardViewModel dot swift, the MainActor and Observable attributes work together so SwiftUI tracks property reads automatically while keeping every mutation on the main thread.',
      'In TaskBoardView dot swift, the dot task modifier launches loadTasks when the view enters the hierarchy and cancels it automatically if the user navigates away.',
      'Finally, TaskBoardTests dot swift verifies state transitions directly against the in-memory actor repository without needing a slow UI test.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
  {
    id: 'android-compose-m3-template',
    trackId: 'android',
    platformLabel: 'Android · Kotlin & Jetpack Compose',
    title: 'Modern Jetpack Compose Material 3 Template Project',
    subtitle:
      'Complete Android Studio project structure using Kotlin 2, Material 3 dynamic color, StateFlow hoisting, and Compose UI verification.',
    depth: 'architecture',
    estimatedMinutes: 14,
    projectStructure: [
      'PulseAndroidApp/',
      '├── settings.gradle.kts        # Root module config',
      '├── build.gradle.kts           # AGP & Compose plugins',
      '└── app/',
      '    ├── build.gradle.kts       # Compose BOM & M3 deps',
      '    └── src/',
      '        ├── main/java/dev/creator/pulse/',
      '        │   ├── MainActivity.kt        # Edge-to-edge host',
      '        │   ├── ui/theme/Theme.kt      # M3 & Dynamic Color',
      '        │   └── ui/tasks/',
      '        │       ├── TaskUiState.kt     # Immutable UI state',
      '        │       ├── TaskViewModel.kt   # StateFlow logic',
      '        │       └── TaskListScreen.kt  # M3 Scaffold UI',
      '        └── androidTest/java/dev/creator/pulse/',
      '            └── TaskListScreenTest.kt  # Compose UI tests',
    ],
    fundamentals: {
      title: 'State Hoisting & Material 3 Surface Hierarchy',
      summary:
        'Modern Jetpack Compose separates stateful screen containers from stateless UI composables. By hoisting StateFlow into a ViewModel and passing immutable state down with event lambdas up, every screen stays previewable and testable.',
      keyPoints: [
        'Use the Compose BOM (Bill of Materials) in Gradle so UI, Material 3, and Tooling versions always align.',
        'Collect StateFlow with collectAsStateWithLifecycle() so backgrounded screens pause unnecessary work.',
        'Enable edge-to-edge rendering with enableEdgeToEdge() and respect innerPadding from Material 3 Scaffold.',
      ],
    },
    architecture: {
      title: 'UDF (Unidirectional Data Flow) with Material 3 Dynamic Color',
      summary:
        'MainActivity configures edge-to-edge system bars and wraps the app in PulseTheme. TaskListRoute connects the ViewModel to a pure TaskListScreen composable, decoupling Android lifecycle APIs from Material 3 rendering.',
      keyPoints: [
        'Support Dynamic Color on Android 12+ with curated light/dark fallback ColorSchemes on older OS levels.',
        'Expose sealed UI states (Loading, Ready, Error) so Empty and Error views are first-class citizens.',
        'Attach testTag or semantic content descriptions for deterministic Compose UI testing.',
      ],
    },
    codeExamples: [
      {
        filename: 'app/build.gradle.kts',
        language: 'kotlin',
        explanation:
          'Modern Kotlin 2 Compose Compiler Gradle configuration with Material 3, Lifecycle runtime compose, and Compose test dependencies.',
        code: `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "dev.creator.pulse"
    compileSdk = 35

    defaultConfig {
        applicationId = "dev.creator.pulse"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildFeatures {
        compose = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.02.00")
    implementation(composeBom)
    androidTestImplementation(composeBom)

    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.activity:activity-compose:1.10.0")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")

    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")

    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
}`,
      },
      {
        filename: 'ui/theme/Theme.kt',
        language: 'kotlin',
        explanation:
          'Material 3 theme supporting Android 12+ Dynamic Color alongside accessible fallback palettes.',
        code: `package dev.creator.pulse.ui.theme

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.dynamicDarkColorScheme
import androidx.compose.material3.dynamicLightColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext

private val LightColors = lightColorScheme(
    primary = Color(0xFF0B57D0),
    onPrimary = Color.White,
    secondary = Color(0xFF475569),
    background = Color(0xFFF8FAFC),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0F172A),
    surfaceVariant = Color(0xFFF1F5F9),
    outline = Color(0xFFCBD5E1)
)

private val DarkColors = darkColorScheme(
    primary = Color(0xFF60A5FA),
    onPrimary = Color(0xFF0F172A),
    secondary = Color(0xFF94A3B8),
    background = Color(0xFF0B1120),
    surface = Color(0xFF131C2E),
    onSurface = Color(0xFFF1F5F9),
    surfaceVariant = Color(0xFF1E293B),
    outline = Color(0xFF334155)
)

@Composable
fun PulseTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = true,
    content: @Composable () -> Unit
) {
    val context = LocalContext.current
    val colorScheme = when {
        dynamicColor && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S -> {
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        }
        darkTheme -> DarkColors
        else -> LightColors
    }

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}`,
      },
      {
        filename: 'ui/tasks/TaskViewModel.kt',
        language: 'kotlin',
        explanation:
          'Immutable UiState and StateFlow ViewModel handling validation and atomic state updates.',
        code: `package dev.creator.pulse.ui.tasks

import androidx.lifecycle.ViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import java.util.UUID

data class StudyItem(
    val id: String = UUID.randomUUID().toString(),
    val title: String,
    val track: String,
    val completed: Boolean = false
)

data class TaskUiState(
    val items: List<StudyItem> = emptyList(),
    val draftTitle: String = "",
    val validationError: String? = null,
    val selectedFilter: String = "All"
) {
    val completedCount: Int get() = items.count { it.completed }
}

class TaskViewModel : ViewModel() {
    private val _uiState = MutableStateFlow(
        TaskUiState(
            items = listOf(
                StudyItem(title = "Configure Material 3 Scaffold", track = "Compose", completed = true),
                StudyItem(title = "Hoist StateFlow to Route", track = "Architecture", completed = false),
                StudyItem(title = "Verify Compose semantics tree", track = "Testing", completed = false),
            )
        )
    )
    val uiState: StateFlow<TaskUiState> = _uiState.asStateFlow()

    fun onDraftChanged(nextTitle: String) {
        _uiState.update { it.copy(draftTitle = nextTitle, validationError = null) }
    }

    fun onFilterSelected(filter: String) {
        _uiState.update { it.copy(selectedFilter = filter) }
    }

    fun onAddTask() {
        val trimmed = _uiState.value.draftTitle.trim()
        if (trimmed.length < 3) {
            _uiState.update {
                it.copy(validationError = "Enter at least 3 characters before adding.")
            }
            return
        }
        val newItem = StudyItem(title = trimmed, track = "Compose")
        _uiState.update {
            it.copy(
                items = listOf(newItem) + it.items,
                draftTitle = "",
                validationError = null
            )
        }
    }

    fun onToggleTask(id: String) {
        _uiState.update { state ->
            state.copy(
                items = state.items.map { item ->
                    if (item.id == id) item.copy(completed = !item.completed) else item
                }
            )
        }
    }
}`,
      },
      {
        filename: 'ui/tasks/TaskListScreen.kt',
        language: 'kotlin',
        explanation:
          'MainActivity and Material 3 TaskListScreen with TopAppBar, FilterChips, OutlinedTextField, and Task cards.',
        code: `package dev.creator.pulse.ui.tasks

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.tooling.preview.Preview
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import dev.creator.pulse.ui.theme.PulseTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            PulseTheme {
                TaskListRoute()
            }
        }
    }
}

@Composable
fun TaskListRoute(viewModel: TaskViewModel = viewModel()) {
    val uiState by viewModel.uiState.collectAsStateWithLifecycle()
    TaskListScreen(
        uiState = uiState,
        onDraftChanged = viewModel::onDraftChanged,
        onFilterSelected = viewModel::onFilterSelected,
        onAddTask = viewModel::onAddTask,
        onToggleTask = viewModel::onToggleTask
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TaskListScreen(
    uiState: TaskUiState,
    onDraftChanged: (String) -> Unit,
    onFilterSelected: (String) -> Unit,
    onAddTask: () -> Unit,
    onToggleTask: (String) -> Unit,
    modifier: Modifier = Modifier
) {
    val visibleItems = when (uiState.selectedFilter) {
        "Active" -> uiState.items.filter { !it.completed }
        "Done" -> uiState.items.filter { it.completed }
        else -> uiState.items
    }

    Scaffold(
        modifier = modifier.fillMaxSize(),
        topBar = {
            TopAppBar(
                title = { Text("Compose Study Studio") },
                actions = {
                    Text(
                        text = "\${uiState.completedCount}/\${uiState.items.size}",
                        style = MaterialTheme.typography.labelLarge,
                        modifier = Modifier.padding(end = 16.dp)
                    )
                }
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                OutlinedTextField(
                    value = uiState.draftTitle,
                    onValueChange = onDraftChanged,
                    label = { Text("New Compose milestone") },
                    isError = uiState.validationError != null,
                    singleLine = true,
                    modifier = Modifier.weight(1f)
                )
                FilledTonalButton(
                    onClick = onAddTask,
                    contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = "Add milestone")
                }
            }

            uiState.validationError?.let { error ->
                Text(
                    text = error,
                    color = MaterialTheme.colorScheme.error,
                    style = MaterialTheme.typography.bodySmall
                )
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf("All", "Active", "Done").forEach { filter ->
                    FilterChip(
                        selected = uiState.selectedFilter == filter,
                        onClick = { onFilterSelected(filter) },
                        label = { Text(filter) }
                    )
                }
            }

            LazyColumn(
                verticalArrangement = Arrangement.spacedBy(8.dp),
                contentPadding = PaddingValues(bottom = 24.dp)
            ) {
                items(visibleItems, key = { it.id }) { item ->
                    ElevatedCard(
                        onClick = { onToggleTask(item.id) },
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(horizontal = 16.dp, vertical = 12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(12.dp)
                        ) {
                            Checkbox(
                                checked = item.completed,
                                onCheckedChange = { onToggleTask(item.id) }
                            )
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = item.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    textDecoration = if (item.completed) {
                                        TextDecoration.LineThrough
                                    } else {
                                        TextDecoration.None
                                    }
                                )
                                Text(
                                    text = item.track,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

@Preview(showBackground = true)
@Composable
private fun TaskListScreenPreview() {
    PulseTheme {
        TaskListScreen(
            uiState = TaskUiState(
                items = listOf(StudyItem(title = "Verify Material 3 layout", track = "Compose"))
            ),
            onDraftChanged = {},
            onFilterSelected = {},
            onAddTask = {},
            onToggleTask = {}
        )
    }
}`,
      },
      {
        filename: 'TaskListScreenTest.kt',
        language: 'kotlin',
        explanation:
          'Compose UI instrumentation test validating adding a task and filtering by completion.',
        code: `package dev.creator.pulse

import androidx.compose.ui.test.*
import androidx.compose.ui.test.junit4.createComposeRule
import dev.creator.pulse.ui.tasks.TaskListRoute
import dev.creator.pulse.ui.tasks.TaskViewModel
import dev.creator.pulse.ui.theme.PulseTheme
import org.junit.Rule
import org.junit.Test

class TaskListScreenTest {
    @get:Rule
    val composeRule = createComposeRule()

    @Test
    fun addingValidTaskDisplaysInList() {
        composeRule.setContent {
            PulseTheme {
                TaskListRoute(viewModel = TaskViewModel())
            }
        }

        composeRule.onNodeWithText("New Compose milestone").performTextInput("Inspect Layout Bounds")
        composeRule.onNodeWithContentDescription("Add milestone").performClick()

        composeRule.onNodeWithText("Inspect Layout Bounds").assertIsDisplayed()
    }
}`,
      },
    ],
    verificationSteps: [
      {
        id: 'and-v1',
        step: 'Sync Gradle and compile debug APK cleanly',
        commandOrAction: './gradlew assembleDebug',
        expectedOutcome: 'BUILD SUCCESSFUL with Compose Compiler plugin enabled and zero warnings.',
      },
      {
        id: 'and-v2',
        step: 'Verify Material 3 Light, Dark, and Dynamic Color previews',
        commandOrAction: 'Open Split Design view in TaskListScreen.kt',
        expectedOutcome: 'Edge-to-edge padding, TopAppBar, and ElevatedCard contrast meet Material 3 specs.',
      },
      {
        id: 'and-v3',
        step: 'Run Compose UI instrumentation tests',
        commandOrAction: './gradlew connectedDebugAndroidTest',
        expectedOutcome: 'TaskListScreenTest passes on emulator or connected device.',
      },
    ],
    voiceScript: [
      'Start by checking app slash build dot gradle dot kts, where the Compose Bill of Materials keeps Material 3, UI, and testing libraries synchronized.',
      'In Theme dot kt, PulseTheme enables Dynamic Color on Android 12 and newer while falling back to a high-contrast slate and cobalt color scheme.',
      'TaskViewModel dot kt exposes an immutable StateFlow so TaskListRoute can collect updates safely with collectAsStateWithLifecycle.',
      'Notice how TaskListScreen stays completely stateless, accepting data and emitting lambdas, which makes both Xcode-style previews and Compose JUnit tests fast.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
  {
    id: 'web-ts-php-contract',
    trackId: 'web',
    platformLabel: 'Web · TypeScript, HTML, CSS & PHP 8.3',
    title: 'Type-Safe Web Contracts & Modern PHP 8.3 PDO API',
    subtitle:
      'Accessible semantic HTML/CSS paired with strict TypeScript fetch wrappers and parameterized PHP 8.3 JSON endpoints.',
    depth: 'production',
    estimatedMinutes: 9,
    fundamentals: {
      title: 'Semantic Markup & Strict Boundary Types',
      summary:
        'Great web interfaces start with native HTML elements (button, label, form) rather than clickable divs, while validating payloads strictly at the TypeScript and PHP boundary.',
      keyPoints: [
        'Use native <form> submission and <button type="submit"> for keyboard accessibility out of the box.',
        'Treat every network response as unknown until validated in TypeScript.',
        'Use PHP 8.3 readonly DTO classes and prepared PDO statements to eliminate SQL injection.',
      ],
    },
    architecture: {
      title: 'Thin Typed Client Over Parameterized PHP Endpoint',
      summary:
        'The frontend calls a single typed API helper with AbortController support, while the PHP endpoint validates input, executes a prepared query, and returns clean JSON with explicit status codes.',
      keyPoints: [
        'Always set Content-Type: application/json and explicit HTTP 4xx/5xx error responses.',
        'Keep CSS layout responsive with CSS Grid and custom properties.',
      ],
    },
    codeExamples: [
      {
        filename: 'apiClient.ts',
        language: 'typescript',
        explanation: 'Type-safe browser fetch client with runtime validation and AbortSignal support.',
        code: `export interface SnippetRecord {
  id: number;
  title: string;
  language: string;
}

export async function createSnippet(
  payload: { title: string; language: string },
  signal?: AbortSignal
): Promise<SnippetRecord> {
  const response = await fetch('/api/snippets.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal,
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(typeof err.error === 'string' ? err.error : 'Server error');
  }

  return (await response.json()) as SnippetRecord;
}`,
      },
      {
        filename: 'snippets.php',
        language: 'php',
        explanation: 'Modern PHP 8.3 strict-typed endpoint with prepared PDO insert.',
        code: `<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

$input = json_decode(file_get_contents('php://input') ?: '{}', true);
$title = trim((string)($input['title'] ?? ''));
$language = trim((string)($input['language'] ?? ''));

if ($title === '' || $language === '') {
    http_response_code(400);
    echo json_encode(['error' => 'Title and language are required.']);
    exit;
}

$pdo = new PDO('sqlite:' . __DIR__ . '/snippets.db', null, null, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
]);

$stmt = $pdo->prepare('INSERT INTO snippets (title, language) VALUES (:title, :language)');
$stmt->execute([':title' => $title, ':language' => $language]);

http_response_code(201);
echo json_encode([
    'id' => (int)$pdo->lastInsertId(),
    'title' => $title,
    'language' => $language,
]);`,
      },
    ],
    verificationSteps: [
      {
        id: 'web-v1',
        step: 'Type-check frontend TypeScript',
        commandOrAction: 'npx tsc --noEmit',
        expectedOutcome: 'Zero type errors across client API contracts.',
      },
      {
        id: 'web-v2',
        step: 'Smoke-test PHP endpoint with curl',
        commandOrAction: 'php -S localhost:8080 & curl -s -X POST localhost:8080/snippets.php -d \'{"title":"Grid","language":"CSS"}\'',
        expectedOutcome: 'HTTP 201 returned with newly inserted JSON record.',
      },
    ],
    voiceScript: [
      'Notice how apiClient dot ts passes an AbortSignal so rapid navigation never updates unmounted UI.',
      'On the server, snippets dot php enables strict types and uses named PDO placeholders so user input is never interpolated into SQL.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
  {
    id: 'linux-shell-hardening',
    trackId: 'linux',
    platformLabel: 'Linux & Bash Scripting',
    title: 'Idempotent Bash Automation & Trap Cleanup',
    subtitle:
      'Production-safe shell scripts using strict mode, atomic temp directories, and systemd service verification.',
    depth: 'production',
    estimatedMinutes: 7,
    fundamentals: {
      title: 'Strict Execution Mode & Safe Quoting',
      summary:
        'Unchecked Bash scripts silently ignore failed commands and break on filenames with spaces. Always start production scripts with set -Eeuo pipefail and quote every expansion.',
      keyPoints: [
        'set -euo pipefail aborts immediately on non-zero exit codes, unset variables, or failed pipes.',
        'Register a trap cleanup EXIT handler so temporary files are never leaked.',
      ],
    },
    architecture: {
      title: 'Atomic Artifact Staging & Systemd Health Checks',
      summary:
        'Stage configuration changes into a mktemp directory, validate syntax before moving into place, and verify service state through systemctl and journalctl.',
      keyPoints: [
        'Lint every script with shellcheck before deploying to servers.',
        'Prefer printf over echo for predictable cross-shell formatting.',
      ],
    },
    codeExamples: [
      {
        filename: 'deploy-check.sh',
        language: 'bash',
        explanation: 'Idempotent Linux backup & service health verification script.',
        code: `#!/usr/bin/env bash
set -Eeuo pipefail

WORK_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

SERVICE_NAME="\${1:-nginx}"

printf 'Checking service: %s\\n' "$SERVICE_NAME"
if systemctl is-active --quiet "$SERVICE_NAME"; then
  printf 'Service %s is active.\\n' "$SERVICE_NAME"
else
  printf 'Service %s is inactive; inspecting recent logs...\\n' "$SERVICE_NAME" >&2
  journalctl -u "$SERVICE_NAME" -n 20 --no-pager >&2
  exit 1
fi`,
      },
    ],
    verificationSteps: [
      {
        id: 'lin-v1',
        step: 'Lint script with ShellCheck',
        commandOrAction: 'shellcheck deploy-check.sh',
        expectedOutcome: 'Zero SC warnings or quoting issues.',
      },
      {
        id: 'lin-v2',
        step: 'Dry-run syntax check',
        commandOrAction: 'bash -n deploy-check.sh',
        expectedOutcome: 'Exits with code 0 confirming valid Bash syntax.',
      },
    ],
    voiceScript: [
      'Line two sets dash E e u o pipefail so any pipeline failure stops execution right away instead of corrupting downstream steps.',
      'The trap cleanup on EXIT guarantees the temporary directory is removed whether the script succeeds or exits early.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
  {
    id: 'backend-rust-go-python-java-cpp',
    trackId: 'backend',
    platformLabel: 'Backend · Rust, Go, Python, Java 21 & C++23',
    title: 'Structured Concurrency Across Systems & Enterprise Stacks',
    subtitle:
      'Side-by-side modern patterns for bounded concurrent workers in Go, Rust (Tokio), Python 3.12, Java 21 Virtual Threads, and C++23.',
    depth: 'architecture',
    estimatedMinutes: 12,
    fundamentals: {
      title: 'Bounded Concurrency & Explicit Error Propagation',
      summary:
        'Spawning unbounded threads or tasks exhausts memory under load. Modern backends bind work to explicit cancellation contexts, semaphores, or structured task groups.',
      keyPoints: [
        'Go uses context.Context + errgroup; Rust uses Tokio JoinSet + Result.',
        'Python 3.12 uses asyncio.TaskGroup; Java 21 uses Virtual Threads with Structured Concurrency.',
        'C++23 favors std::jthread (automatic join) and std::expected over raw new/delete.',
      ],
    },
    architecture: {
      title: 'Graceful Shutdown & Backpressure Boundaries',
      summary:
        'Each runtime propagates cancellation from parent to child tasks so a single timeout or upstream failure cleanly aborts remaining work.',
      keyPoints: [
        'Never swallow errors silently; attach context at service boundaries.',
        'Keep worker pools bounded by CPU cores or connection pool limits.',
      ],
    },
    codeExamples: [
      {
        filename: 'worker.go',
        language: 'go',
        explanation: 'Go bounded concurrent worker pool with context cancellation.',
        code: `package main

import (
	"context"
	"fmt"
	"sync"
	"time"
)

func processJobs(ctx context.Context, jobs []int) error {
	var wg sync.WaitGroup
	sem := make(chan struct{}, 4) // Max 4 concurrent workers

	for _, job := range jobs {
		select {
		case <-ctx.Done():
			return ctx.Err()
		case sem <- struct{}{}:
		}

		wg.Add(1)
		go func(id int) {
			defer wg.Done()
			defer func() { <-sem }()
			fmt.Printf("Processed job %d\\n", id)
		}(job)
	}

	wg.Wait()
	return nil
}

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()
	if err := processJobs(ctx, []int{1, 2, 3, 4, 5}); err != nil {
		fmt.Println("Error:", err)
	}
}`,
      },
      {
        filename: 'main.rs',
        language: 'rust',
        explanation: 'Rust memory-safe concurrent task execution with Result error propagation.',
        code: `use std::thread;

fn sum_chunks(values: &[i32]) -> Result<i32, &'static str> {
    if values.is_empty() {
        return Err("input slice must not be empty");
    }
    let mid = values.len() / 2;
    let (left, right) = values.split_at(mid);

    let total = thread::scope(|scope| {
        let left_handle = scope.spawn(|| left.iter().sum::<i32>());
        let right_sum: i32 = right.iter().sum();
        left_handle.join().unwrap_or(0) + right_sum
    });

    Ok(total)
}

fn main() {
    match sum_chunks(&[10, 20, 30, 40]) {
        Ok(sum) => println!("Total sum: {sum}"),
        Err(err) => eprintln!("Error: {err}"),
    }
}`,
      },
      {
        filename: 'WorkerService.java',
        language: 'java',
        explanation: 'Java 21 Virtual Threads executor with Record DTO and try-with-resources.',
        code: `import java.util.List;
import java.util.concurrent.Executors;

public class WorkerService {
    public record JobResult(int id, String status) {}

    public static void main(String[] args) throws Exception {
        List<Integer> jobs = List.of(1, 2, 3, 4);
        try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
            var futures = jobs.stream()
                .map(id -> executor.submit(() -> new JobResult(id, "OK")))
                .toList();

            for (var future : futures) {
                System.out.println(future.get());
            }
        }
    }
}`,
      },
      {
        filename: 'pipeline.py',
        language: 'python',
        explanation: 'Python 3.12 asyncio.TaskGroup with structured error aggregation.',
        code: `import asyncio
from dataclasses import dataclass

@dataclass(frozen=True)
class TaskOutcome:
    job_id: int
    status: str

async def run_job(job_id: int) -> TaskOutcome:
    await asyncio.sleep(0.05)
    return TaskOutcome(job_id=job_id, status="complete")

async def main() -> None:
    results: list[TaskOutcome] = []
    async with asyncio.TaskGroup() as group:
        tasks = [group.create_task(run_job(i)) for i in range(1, 5)]
    results = [t.result() for t in tasks]
    print(results)

if __name__ == "__main__":
    asyncio.run(main())`,
      },
      {
        filename: 'safe_worker.cpp',
        language: 'cpp',
        explanation: 'Modern C++23 RAII jthread and std::expected without manual memory management.',
        code: `#include <expected>
#include <iostream>
#include <numeric>
#include <string>
#include <thread>
#include <vector>

std::expected<int, std::string> compute_sum(const std::vector<int>& data) {
    if (data.empty()) {
        return std::unexpected("Input vector cannot be empty");
    }
    int total = 0;
    {
        std::jthread worker([&]() {
            total = std::accumulate(data.begin(), data.end(), 0);
        });
    } // std::jthread automatically joins here on scope exit
    return total;
}

int main() {
    if (auto res = compute_sum({4, 8, 15, 16})) {
        std::cout << "Sum: " << *res << "\\n";
    } else {
        std::cerr << "Error: " << res.error() << "\\n";
    }
}`,
      },
    ],
    verificationSteps: [
      {
        id: 'be-v1',
        step: 'Run Go race detector',
        commandOrAction: 'go test -race ./... && go run worker.go',
        expectedOutcome: 'All jobs complete cleanly with zero data races.',
      },
      {
        id: 'be-v2',
        step: 'Compile Rust and C++23 with strict warnings',
        commandOrAction: 'rustc main.rs && g++ -std=c++23 -Wall -Wextra safe_worker.cpp -o safe_worker',
        expectedOutcome: 'Both binaries compile cleanly and print expected totals.',
      },
    ],
    voiceScript: [
      'Across Go, Rust, Java 21, Python, and C++23, the core lesson is structured concurrency: every spawned task has an explicit owner scope.',
      'In Go we bound concurrency using a semaphore channel and a timeout context, while Rust uses thread scope to borrow stack slices safely without cloning.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
  {
    id: 'aiml-mojo-simd',
    trackId: 'aiml',
    platformLabel: 'AI / ML · Mojo & Python Inference',
    title: 'SIMD Vectorized Dot Product in Mojo & Python',
    subtitle:
      'Writing systems-speed numerical kernels with Mojo fn, SIMD registers, and Python interoperability.',
    depth: 'production',
    estimatedMinutes: 8,
    fundamentals: {
      title: 'Why Mojo Accelerates AI Loops',
      summary:
        'Python offers ergonomic ML orchestration, while Mojo compiles static fn routines down to hardware SIMD vector instructions without leaving Python syntax behind.',
      keyPoints: [
        'Use fn instead of def for compile-time type checking and zero-overhead loops.',
        'Pack contiguous Float32 elements into SIMD[DType.float32, width] lanes.',
      ],
    },
    architecture: {
      title: 'Vectorized Kernel + Remainder Tail Loop',
      summary:
        'Process elements in aligned SIMD chunks for maximum throughput, then handle any trailing elements safely in a scalar tail loop.',
      keyPoints: [
        'Always verify numerical equivalence against a pure Python / NumPy reference.',
        'Keep memory buffers contiguous to avoid cache misses.',
      ],
    },
    codeExamples: [
      {
        filename: 'dot_kernel.mojo',
        language: 'mojo',
        explanation: 'Compile-time parameterized SIMD dot-product kernel in Mojo.',
        code: `from algorithm import vectorize
from sys.info import simdwidthof

fn dot_product(
    a: UnsafePointer[Float32],
    b: UnsafePointer[Float32],
    length: Int,
) -> Float32:
    alias width = simdwidthof[DType.float32]()
    var acc = SIMD[DType.float32, width](0.0)

    var i = 0
    while i + width <= length:
        let va = a.load[width=width](i)
        let vb = b.load[width=width](i)
        acc += va * vb
        i += width

    var total = acc.reduce_add()
    while i < length:
        total += a[i] * b[i]
        i += 1

    return total`,
      },
    ],
    verificationSteps: [
      {
        id: 'ml-v1',
        step: 'Build and run Mojo kernel benchmark',
        commandOrAction: 'mojo run dot_kernel.mojo',
        expectedOutcome: 'Dot product matches NumPy float32 reference within 1e-5 tolerance.',
      },
    ],
    voiceScript: [
      'In dot_kernel dot mojo, alias width queries the host CPU SIMD width at compile time.',
      'The main loop multiplies vector lanes in parallel and finishes with reduce_add plus a scalar tail loop.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
  {
    id: 'embedded-esp32-arduino-stm32-rpi-fpga',
    trackId: 'embedded',
    platformLabel: 'Embedded · ESP32, Arduino Uno, STM32, RPi & FPGA',
    title: 'Deterministic Embedded Firmware & Synthesizable RTL',
    subtitle:
      'Non-blocking timers, FreeRTOS ISR queues on ESP32, STM32 HAL PWM, Raspberry Pi libgpiod, and SystemVerilog FPGA state machines.',
    depth: 'architecture',
    estimatedMinutes: 15,
    fundamentals: {
      title: 'Never Block Inside Interrupts or Main Control Loops',
      summary:
        'Embedded bugs almost always come from calling delay() inside control loops or performing heap allocation/Serial prints inside hardware interrupt service routines (ISRs).',
      keyPoints: [
        'Arduino Uno & STM32: replace delay() with millis() or hardware timer capture.',
        'ESP32 FreeRTOS: keep IRAM_ATTR ISRs tiny and hand off events via xQueueSendFromISR.',
        'FPGA (SystemVerilog): separate synchronous flip-flop state updates from combinational next-state logic.',
      ],
    },
    architecture: {
      title: 'Hardware-First Signal Pipeline & Bench Verification',
      summary:
        'Each target hardware platform enforces timing determinism at its natural abstraction: FreeRTOS queues on ESP32, HAL timers on STM32, character-device GPIO on Raspberry Pi Linux, and clocked FSMs on FPGAs.',
      keyPoints: [
        'Verify firmware timing with serial timestamps or a logic analyzer before field deployment.',
        'Simulate SystemVerilog RTL in Icarus Verilog or Verilator before synthesizing bitstreams.',
      ],
    },
    codeExamples: [
      {
        filename: 'esp32_freertos_isr.cpp',
        language: 'cpp',
        explanation: 'ESP32 interrupt-safe button/sensor queue using FreeRTOS.',
        code: `#include <Arduino.h>

static QueueHandle_t eventQueue = nullptr;
constexpr int SENSOR_PIN = 4;

void IRAM_ATTR onSensorEdge() {
    uint32_t timestampMs = millis();
    BaseType_t higherPriorityTaskWoken = pdFALSE;
    xQueueSendFromISR(eventQueue, &timestampMs, &higherPriorityTaskWoken);
    if (higherPriorityTaskWoken) {
        portYIELD_FROM_ISR();
    }
}

void sensorTask(void* param) {
    uint32_t eventTime = 0;
    for (;;) {
        if (xQueueReceive(eventQueue, &eventTime, portMAX_DELAY) == pdTRUE) {
            Serial.printf("Sensor pulse captured at %lu ms\\n", eventTime);
        }
    }
}

void setup() {
    Serial.begin(115200);
    pinMode(SENSOR_PIN, INPUT_PULLUP);
    eventQueue = xQueueCreate(16, sizeof(uint32_t));
    xTaskCreatePinnedToCore(sensorTask, "SensorTask", 4096, nullptr, 2, nullptr, 1);
    attachInterrupt(digitalPinToInterrupt(SENSOR_PIN), onSensorEdge, FALLING);
}

void loop() {
    vTaskDelay(pdMS_TO_TICKS(1000));
}`,
      },
      {
        filename: 'arduino_uno_nonblocking.ino',
        language: 'cpp',
        explanation: 'Arduino Uno non-blocking millis() scheduler without delay().',
        code: `constexpr uint8_t LED_PIN = 13;
constexpr unsigned long INTERVAL_MS = 500;

unsigned long previousMs = 0;
bool ledState = false;

void setup() {
    pinMode(LED_PIN, OUTPUT);
    Serial.begin(9600);
}

void loop() {
    const unsigned long now = millis();
    if (now - previousMs >= INTERVAL_MS) {
        previousMs = now;
        ledState = !ledState;
        digitalWrite(LED_PIN, ledState ? HIGH : LOW);
        Serial.println(ledState ? "LED ON" : "LED OFF");
    }
}`,
      },
      {
        filename: 'stm32_pwm_hal.c',
        language: 'c',
        explanation: 'STM32 HAL duty-cycle update with clamped bounds.',
        code: `#include "main.h"

extern TIM_HandleTypeDef htim2;

void set_motor_duty_percent(uint8_t percent) {
    if (percent > 100U) {
        percent = 100U;
    }
    const uint32_t period = __HAL_TIM_GET_AUTORELOAD(&htim2);
    const uint32_t compare = (period * percent) / 100U;
    __HAL_TIM_SET_COMPARE(&htim2, TIM_CHANNEL_1, compare);
}`,
      },
      {
        filename: 'rpi_gpiod_sensor.py',
        language: 'python',
        explanation: 'Modern Raspberry Pi OS Linux GPIO access using gpiod v2.',
        code: `import gpiod
from gpiod.line import Direction, Value
import time

CHIP_PATH = "/dev/gpiochip4"  # Raspberry Pi 5 RP1 GPIO controller
LED_LINE = 17

with gpiod.request_lines(
    CHIP_PATH,
    consumer="creator-ai-monitor",
    config={LED_LINE: gpiod.LineSettings(direction=Direction.OUTPUT, output_value=Value.INACTIVE)},
) as request:
    for _ in range(5):
        request.set_value(LED_LINE, Value.ACTIVE)
        time.sleep(0.25)
        request.set_value(LED_LINE, Value.INACTIVE)
        time.sleep(0.25)`,
      },
      {
        filename: 'uart_tx_fsm.sv',
        language: 'systemverilog',
        explanation: 'Synthesizable FPGA UART/pulse controller state machine in SystemVerilog.',
        code: `module pulse_fsm (
    input  logic clk,
    input  logic rst_n,
    input  logic trigger,
    output logic pulse_out
);
    typedef enum logic [1:0] {
        IDLE   = 2'b00,
        ACTIVE = 2'b01,
        COOLDOWN = 2'b10
    } state_t;

    state_t state, next_state;

    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n)
            state <= IDLE;
        else
            state <= next_state;
    end

    always_comb begin
        next_state = state;
        pulse_out  = 1'b0;
        case (state)
            IDLE:     if (trigger) next_state = ACTIVE;
            ACTIVE:   begin pulse_out = 1'b1; next_state = COOLDOWN; end
            COOLDOWN: next_state = IDLE;
            default:  next_state = IDLE;
        endcase
    end
endmodule`,
      },
    ],
    verificationSteps: [
      {
        id: 'emb-v1',
        step: 'Compile and flash ESP32 firmware via PlatformIO',
        commandOrAction: 'pio run -t upload && pio device monitor -b 115200',
        expectedOutcome: 'Serial monitor prints deterministic millisecond timestamps on GPIO 4 falling edges.',
      },
      {
        id: 'emb-v2',
        step: 'Simulate SystemVerilog FSM before FPGA synthesis',
        commandOrAction: 'iverilog -g2012 -o sim.vvp uart_tx_fsm.sv tb.sv && vvp sim.vvp',
        expectedOutcome: 'Waveform confirms single-cycle pulse_out followed by COOLDOWN state.',
      },
    ],
    voiceScript: [
      'Across microcontrollers and FPGAs, timing determinism comes from never blocking the main execution path.',
      'On ESP32, the interrupt handler sits in IRAM and pushes a four-byte timestamp into a FreeRTOS queue so serial printing happens safely in a worker task.',
      'In the SystemVerilog FPGA module, synchronous state transitions live inside always_ff while outputs are derived cleanly inside always_comb.',
    ],
    createdAt: '2026-12-16T00:00:00Z',
  },
];
