package com.vafa.codeai

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONObject

private val NavyBg = Color(0xFF08101F)
private val NavySurface = Color(0xFF101B33)
private val ElectricBlue = Color(0xFF2563EB)

data class ChatTurn(val role: String, val text: String)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            var isPersian by remember { mutableStateOf(true) }
            var isDark by remember { mutableStateOf(true) }
            val scheme = if (isDark) {
                darkColorScheme(primary = ElectricBlue, background = NavyBg, surface = NavySurface)
            } else {
                lightColorScheme(primary = ElectricBlue)
            }
            MaterialTheme(colorScheme = scheme) {
                CompositionLocalProvider(
                    LocalLayoutDirection provides if (isPersian) LayoutDirection.Rtl else LayoutDirection.Ltr
                ) {
                    VafaMobileRoot(
                        isPersian = isPersian,
                        isDark = isDark,
                        onToggleLang = { isPersian = !isPersian },
                        onToggleTheme = { isDark = !isDark }
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun VafaMobileRoot(
    isPersian: Boolean,
    isDark: Boolean,
    onToggleLang: () -> Unit,
    onToggleTheme: () -> Unit
) {
    var currentTab by remember { mutableIntStateOf(0) }
    var serverUrl by remember { mutableStateOf("http://10.0.2.2:3000") }
    var promptInput by remember { mutableStateOf("") }
    var activeProjectId by remember { mutableStateOf<String?>(null) }
    var isRunning by remember { mutableStateOf(false) }
    val messages = remember {
        mutableStateListOf(
            ChatTurn("assistant", if (isPersian) "سلام! موتور اختصاصی Vafa AI آماده تولید پروژه است." else "Vafa AI Coding Engine ready.")
        )
    }
    val scope = rememberCoroutineScope()
    val client = remember { OkHttpClient() }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text("Vafa Code AI", fontWeight = FontWeight.Bold) },
                actions = {
                    TextButton(onClick = onToggleLang) { Text(if (isPersian) "EN" else "FA") }
                    IconButton(onClick = onToggleTheme) {
                        Icon(if (isDark) Icons.Default.LightMode else Icons.Default.DarkMode, contentDescription = "Theme")
                    }
                }
            )
        },
        bottomBar = {
            NavigationBar {
                NavigationBarItem(
                    selected = currentTab == 0,
                    onClick = { currentTab = 0 },
                    icon = { Icon(Icons.Default.Chat, contentDescription = null) },
                    label = { Text(if (isPersian) "چت هوشمند" else "AI Chat") }
                )
                NavigationBarItem(
                    selected = currentTab == 1,
                    onClick = { currentTab = 1 },
                    icon = { Icon(Icons.Default.Folder, contentDescription = null) },
                    label = { Text(if (isPersian) "پروژه‌ها" else "Projects") }
                )
                NavigationBarItem(
                    selected = currentTab == 2,
                    onClick = { currentTab = 2 },
                    icon = { Icon(Icons.Default.Settings, contentDescription = null) },
                    label = { Text(if (isPersian) "تنظیمات" else "Settings") }
                )
            }
        }
    ) { padding ->
        when (currentTab) {
            0 -> Column(modifier = Modifier.padding(padding).fillMaxSize().padding(12.dp)) {
                LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(messages) { msg ->
                        val isUser = msg.role == "user"
                        Box(
                            modifier = Modifier.fillMaxWidth(),
                            contentAlignment = if (isUser) Alignment.CenterEnd else Alignment.CenterStart
                        ) {
                            Surface(
                                shape = RoundedCornerShape(12.dp),
                                color = if (isUser) ElectricBlue else MaterialTheme.colorScheme.surface
                            ) {
                                Text(
                                    text = msg.text,
                                    modifier = Modifier.padding(12.dp),
                                    color = if (isUser) Color.White else MaterialTheme.colorScheme.onSurface
                                )
                            }
                        }
                    }
                }
                Row(
                    modifier = Modifier.fillMaxWidth().padding(top = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    OutlinedTextField(
                        value = promptInput,
                        onValueChange = { promptInput = it },
                        modifier = Modifier.weight(1f),
                        placeholder = { Text(if (isPersian) "دستور ساخت پروژه..." else "Describe software to build...") }
                    )
                    Button(
                        enabled = !isRunning && promptInput.isNotBlank(),
                        onClick = {
                            val text = promptInput.trim()
                            promptInput = ""
                            messages.add(ChatTurn("user", text))
                            isRunning = true
                            scope.launch {
                                val reply = runCatching {
                                    withContext(Dispatchers.IO) {
                                        val json = JSONObject().apply {
                                            put("prompt", text)
                                            if (activeProjectId != null) put("project_id", activeProjectId)
                                        }
                                        val req = Request.Builder()
                                            .url("$serverUrl/api/chat/run")
                                            .post(json.toString().toRequestBody("application/json".toMediaType()))
                                            .build()
                                        client.newCall(req).execute().use { resp ->
                                            val bodyStr = resp.body?.string().orEmpty()
                                            val obj = JSONObject(bodyStr)
                                            activeProjectId = obj.optString("project_id", activeProjectId)
                                            obj.optString("reply", bodyStr)
                                        }
                                    }
                                }.getOrElse { err -> "Connection error: ${err.message}" }
                                messages.add(ChatTurn("assistant", reply))
                                isRunning = false
                            }
                        }
                    ) {
                        Icon(Icons.Default.Send, contentDescription = "Send")
                    }
                }
            }
            1 -> Column(modifier = Modifier.padding(padding).padding(16.dp)) {
                Text(
                    text = if (isPersian) "پروژه فعال:" else "Active Project:",
                    fontWeight = FontWeight.SemiBold
                )
                Spacer(modifier = Modifier.height(8.dp))
                Text(
                    text = activeProjectId ?: (if (isPersian) "هنوز پروژه‌ای ساخته نشده" else "No active project yet"),
                    fontFamily = FontFamily.Monospace
                )
            }
            else -> Column(modifier = Modifier.padding(padding).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(if (isPersian) "آدرس سرور اختصاصی Vafa AI" else "Self-Hosted Vafa Backend URL", fontWeight = FontWeight.SemiBold)
                OutlinedTextField(
                    value = serverUrl,
                    onValueChange = { serverUrl = it },
                    modifier = Modifier.fillMaxWidth()
                )
                Text(
                    text = if (isPersian) "بدون نیاز به OpenAI، Gemini یا Claude API" else "Zero OpenAI, Gemini, or Claude API dependencies",
                    style = MaterialTheme.typography.bodySmall
                )
            }
        }
    }
}
