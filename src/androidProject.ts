import JSZip from 'jszip';

const PACKAGE_PATH = 'app/src/main/java/com/dailykhata/app';

const SETTINGS_GRADLE = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "DailyKhata"
include(":app")
`;

const ROOT_BUILD_GRADLE = `plugins {
    id("com.android.application") version "8.7.2" apply false
    id("org.jetbrains.kotlin.android") version "2.0.21" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.0.21" apply false
    id("com.google.devtools.ksp") version "2.0.21-1.0.28" apply false
}
`;

const APP_BUILD_GRADLE = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    id("com.google.devtools.ksp")
}

android {
    namespace = "com.dailykhata.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.dailykhata.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
    }
    buildFeatures {
        compose = true
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2024.10.01")
    implementation(composeBom)
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    implementation("androidx.navigation:navigation-compose:2.8.4")

    // Room SQLite Database (Offline local persistence)
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    ksp("androidx.room:room-compiler:2.6.1")

    // JSON Backup & Restore
    implementation("com.google.code.gson:gson:2.11.0")
}
`;

const MANIFEST_XML = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application
        android:allowBackup="true"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@android:style/Theme.Material.Light.NoActionBar">
        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:windowSoftInputMode="adjustResize">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <provider
            android:name="androidx.core.content.FileProvider"
            android:authorities="\${applicationId}.fileprovider"
            android:exported="false"
            android:grantUriPermissions="true">
            <meta-data
                android:name="android.support.FILE_PROVIDER_PATHS"
                android:resource="@xml/file_paths" />
        </provider>
    </application>
</manifest>
`;

const FILE_PATHS_XML = `<?xml version="1.0" encoding="utf-8"?>
<paths>
    <cache-path name="reports" path="reports/" />
    <files-path name="backups" path="backups/" />
</paths>
`;

const STRINGS_EN = `<resources>
    <string name="app_name">Daily Khata</string>
    <string name="nav_home">Home</string>
    <string name="nav_receipt">Receipt</string>
    <string name="nav_payment">Payment</string>
    <string name="nav_expense">Expense</string>
    <string name="nav_reports">Reports</string>
    <string name="opening_cash">Today\'s Opening Cash</string>
    <string name="cash_receipt">Today\'s Cash Receipt</string>
    <string name="cash_payment">Today\'s Cash Payment</string>
    <string name="expenses">Today\'s Expenses</string>
    <string name="closing_cash">Today\'s Closing Cash</string>
    <string name="monthly_receipt">Total Monthly Receipt</string>
    <string name="monthly_payment">Total Monthly Payment</string>
    <string name="save_receipt">Save Receipt</string>
    <string name="save_payment">Save Payment</string>
    <string name="save_expense">Save Expense</string>
    <string name="export_pdf">Export PDF</string>
    <string name="export_csv">Export Excel (CSV)</string>
    <string name="backup_json">Export JSON Backup</string>
</resources>
`;

const STRINGS_HI = `<resources>
    <string name="app_name">दैनिक खाता</string>
    <string name="nav_home">होम</string>
    <string name="nav_receipt">नकद जमा</string>
    <string name="nav_payment">भुगतान</string>
    <string name="nav_expense">खर्च</string>
    <string name="nav_reports">रिपोर्ट</string>
    <string name="opening_cash">आज का ओपनिंग कैश</string>
    <string name="cash_receipt">आज की नकद जमा</string>
    <string name="cash_payment">आज का नकद भुगतान</string>
    <string name="expenses">आज के खर्च</string>
    <string name="closing_cash">आज का क्लोजिंग कैश</string>
    <string name="monthly_receipt">कुल मासिक जमा</string>
    <string name="monthly_payment">कुल मासिक भुगतान</string>
    <string name="save_receipt">रसीद सहेजें</string>
    <string name="save_payment">भुगतान सहेजें</string>
    <string name="save_expense">खर्च सहेजें</string>
    <string name="export_pdf">PDF एक्सपोर्ट</string>
    <string name="export_csv">Excel (CSV) एक्सपोर्ट</string>
    <string name="backup_json">JSON बैकअप</string>
</resources>
`;

const ENTITIES_KT = `package com.dailykhata.app.data

import androidx.room.Entity
import androidx.room.PrimaryKey

enum class TxType { RECEIPT, PAYMENT, EXPENSE }
enum class PaymentMode { CASH, UPI, BANK }

@Entity(tableName = "transactions")
data class TransactionEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val type: TxType,
    val voucherNo: String,
    val date: String, // YYYY-MM-DD
    val partyName: String,
    val category: String? = null,
    val description: String = "",
    val paymentMode: PaymentMode = PaymentMode.CASH,
    val amount: Double,
    val notes: String = "",
    val createdAt: Long = System.currentTimeMillis()
)

@Entity(tableName = "opening_balances")
data class OpeningBalanceEntity(
    @PrimaryKey val date: String, // YYYY-MM-DD
    val amount: Double
)

object ExpenseCategories {
    val all = listOf(
        "Shop Rent",
        "Electricity Bill",
        "Salary",
        "Tea / Food",
        "Transport",
        "Petrol / Diesel",
        "Loading / Unloading",
        "Office Expenses",
        "Other Expenses"
    )
}
`;

const DAO_KT = `package com.dailykhata.app.data

import androidx.room.*
import kotlinx.coroutines.flow.Flow

@Dao
interface KhataDao {
    @Query("SELECT * FROM transactions ORDER BY date DESC, createdAt DESC")
    fun observeAll(): Flow<List<TransactionEntity>>

    @Query("SELECT * FROM transactions ORDER BY date ASC, createdAt ASC")
    suspend fun getAllAsc(): List<TransactionEntity>

    @Query("SELECT * FROM transactions WHERE date BETWEEN :from AND :to ORDER BY date ASC, createdAt ASC")
    suspend fun getBetween(from: String, to: String): List<TransactionEntity>

    @Query("SELECT COUNT(*) FROM transactions WHERE type = :type")
    suspend fun countByType(type: TxType): Int

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun upsert(entry: TransactionEntity): Long

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertAll(entries: List<TransactionEntity>)

    @Delete
    suspend fun delete(entry: TransactionEntity)

    @Query("DELETE FROM transactions")
    suspend fun clearTransactions()

    @Query("SELECT * FROM opening_balances")
    fun observeOpeningBalances(): Flow<List<OpeningBalanceEntity>>

    @Query("SELECT * FROM opening_balances")
    suspend fun getAllOpeningBalances(): List<OpeningBalanceEntity>

    @Query("SELECT * FROM opening_balances WHERE date = :date LIMIT 1")
    suspend fun getOpeningBalance(date: String): OpeningBalanceEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun saveOpeningBalance(entry: OpeningBalanceEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertOpeningBalances(entries: List<OpeningBalanceEntity>)
}
`;

const DATABASE_KT = `package com.dailykhata.app.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.TypeConverter
import androidx.room.TypeConverters

class KhataConverters {
    @TypeConverter fun fromTxType(value: TxType): String = value.name
    @TypeConverter fun toTxType(value: String): TxType = TxType.valueOf(value)
    @TypeConverter fun fromPaymentMode(value: PaymentMode): String = value.name
    @TypeConverter fun toPaymentMode(value: String): PaymentMode = PaymentMode.valueOf(value)
}

@Database(
    entities = [TransactionEntity::class, OpeningBalanceEntity::class],
    version = 1,
    exportSchema = false
)
@TypeConverters(KhataConverters::class)
abstract class KhataDatabase : RoomDatabase() {
    abstract fun dao(): KhataDao

    companion object {
        @Volatile private var INSTANCE: KhataDatabase? = null

        fun getInstance(context: Context): KhataDatabase {
            return INSTANCE ?: synchronized(this) {
                INSTANCE ?: Room.databaseBuilder(
                    context.applicationContext,
                    KhataDatabase::class.java,
                    "daily_khata.db"
                ).build().also { INSTANCE = it }
            }
        }
    }
}
`;

const REPOSITORY_KT = `package com.dailykhata.app.data

import android.content.Context
import com.google.gson.Gson
import java.io.File
import java.time.LocalDate

data class DaySummary(
    val date: String,
    val openingCash: Double,
    val cashReceipt: Double,
    val cashPayment: Double,
    val cashExpense: Double,
    val closingCash: Double,
    val monthlyReceipt: Double,
    val monthlyPayment: Double
)

data class BackupPayload(
    val version: Int = 1,
    val exportedAt: String = LocalDate.now().toString(),
    val transactions: List<TransactionEntity>,
    val openingBalances: List<OpeningBalanceEntity>
)

class KhataRepository(private val dao: KhataDao) {
    val transactionsFlow = dao.observeAll()
    val openingFlow = dao.observeOpeningBalances()

    suspend fun nextVoucherNo(type: TxType): String {
        val prefix = when (type) {
            TxType.RECEIPT -> "CR"
            TxType.PAYMENT -> "CP"
            TxType.EXPENSE -> "EX"
        }
        val next = dao.countByType(type) + 1
        return "$prefix-\${next.toString().padStart(4, '0')}"
    }

    suspend fun save(entry: TransactionEntity) = dao.upsert(entry)
    suspend fun delete(entry: TransactionEntity) = dao.delete(entry)
    suspend fun setOpeningCash(date: String, amount: Double) =
        dao.saveOpeningBalance(OpeningBalanceEntity(date, amount))

    /**
     * Strict accounting rules:
     * - Cash Receipt increases cash balance.
     * - Cash Payment & Cash Expense decrease cash balance.
     * - UPI and Bank entries DO NOT affect physical cash balance.
     * - Opening cash uses manual entry if present, otherwise carries forward prior day closing cash.
     */
    fun computeDaySummary(
        date: String,
        allTx: List<TransactionEntity>,
        openings: Map<String, Double>
    ): DaySummary {
        val priorOverride = openings.keys.filter { it < date }.maxOrNull()
        var opening = openings[date] ?: run {
            var running = priorOverride?.let { openings[it] } ?: 0.0
            for (t in allTx) {
                if (t.paymentMode != PaymentMode.CASH) continue
                if (t.date >= date) continue
                if (priorOverride != null && t.date < priorOverride) continue
                running += if (t.type == TxType.RECEIPT) t.amount else -t.amount
            }
            running
        }

        val todayTx = allTx.filter { it.date == date }
        val cashReceipt = todayTx.filter { it.type == TxType.RECEIPT && it.paymentMode == PaymentMode.CASH }.sumOf { it.amount }
        val cashPayment = todayTx.filter { it.type == TxType.PAYMENT && it.paymentMode == PaymentMode.CASH }.sumOf { it.amount }
        val cashExpense = todayTx.filter { it.type == TxType.EXPENSE && it.paymentMode == PaymentMode.CASH }.sumOf { it.amount }
        val closing = opening + cashReceipt - cashPayment - cashExpense

        val ym = date.take(7)
        val monthTx = allTx.filter { it.date.startsWith(ym) }
        val monthlyReceipt = monthTx.filter { it.type == TxType.RECEIPT }.sumOf { it.amount }
        val monthlyPayment = monthTx.filter { it.type != TxType.RECEIPT }.sumOf { it.amount }

        return DaySummary(date, opening, cashReceipt, cashPayment, cashExpense, closing, monthlyReceipt, monthlyPayment)
    }

    suspend fun exportJsonBackup(context: Context): File {
        val payload = BackupPayload(
            transactions = dao.getAllAsc(),
            openingBalances = dao.getAllOpeningBalances()
        )
        val dir = File(context.filesDir, "backups").apply { mkdirs() }
        val file = File(dir, "DailyKhata_Backup_\${LocalDate.now()}.json")
        file.writeText(Gson().toJson(payload))
        return file
    }

    suspend fun restoreJsonBackup(json: String) {
        val payload = Gson().fromJson(json, BackupPayload::class.java) ?: return
        dao.clearTransactions()
        dao.insertAll(payload.transactions)
        dao.insertOpeningBalances(payload.openingBalances)
    }
}
`;

const EXPORT_UTIL_KT = `package com.dailykhata.app.util

import android.content.Context
import android.content.Intent
import android.graphics.Paint
import android.graphics.pdf.PdfDocument
import androidx.core.content.FileProvider
import com.dailykhata.app.data.DaySummary
import com.dailykhata.app.data.TransactionEntity
import java.io.File
import java.io.FileOutputStream

object ReportExporter {
    fun exportPdf(
        context: Context,
        shopName: String,
        title: String,
        summary: DaySummary,
        entries: List<TransactionEntity>
    ): File {
        val doc = PdfDocument()
        val pageInfo = PdfDocument.PageInfo.Builder(595, 842, 1).create()
        val page = doc.startPage(pageInfo)
        val canvas = page.canvas
        val paint = Paint().apply { textSize = 16f; isFakeBoldText = true }

        canvas.drawText(shopName, 32f, 44f, paint)
        paint.textSize = 11f; paint.isFakeBoldText = false
        canvas.drawText("$title  |  Date: \${summary.date}", 32f, 64f, paint)
        canvas.drawText(
            "Opening: Rs.\${summary.openingCash} | Receipt: Rs.\${summary.cashReceipt} | Payment: Rs.\${summary.cashPayment} | Expense: Rs.\${summary.cashExpense} | Closing: Rs.\${summary.closingCash}",
            32f,
            86f,
            paint
        )

        var y = 116f
        paint.textSize = 10f
        for (e in entries.take(36)) {
            val line = "\${e.date}  \${e.voucherNo}  \${e.type}  \${e.partyName}  [\${e.paymentMode}]  Rs.\${e.amount}"
            canvas.drawText(line, 32f, y, paint)
            y += 18f
        }

        doc.finishPage(page)
        val dir = File(context.cacheDir, "reports").apply { mkdirs() }
        val file = File(dir, "DailyKhata_\${summary.date}.pdf")
        FileOutputStream(file).use { doc.writeTo(it) }
        doc.close()
        return file
    }

    fun exportCsvForExcel(
        context: Context,
        entries: List<TransactionEntity>,
        fileName: String
    ): File {
        val dir = File(context.cacheDir, "reports").apply { mkdirs() }
        val file = File(dir, fileName)
        val header = "Date,Voucher,Type,Category,Party,Description,Mode,Amount,Notes\\n"
        val body = entries.joinToString("\\n") { e ->
            listOf(
                e.date,
                e.voucherNo,
                e.type.name,
                e.category.orEmpty(),
                e.partyName.replace(",", " "),
                e.description.replace(",", " "),
                e.paymentMode.name,
                e.amount.toString(),
                e.notes.replace(",", " ")
            ).joinToString(",")
        }
        file.writeText(header + body)
        return file
    }

    fun shareFile(context: Context, file: File, mimeType: String) {
        val uri = FileProvider.getUriForFile(context, "\${context.packageName}.fileprovider", file)
        val intent = Intent(Intent.ACTION_SEND).apply {
            type = mimeType
            putExtra(Intent.EXTRA_STREAM, uri)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        context.startActivity(Intent.createChooser(intent, "Share Report"))
    }
}
`;

const VIEWMODEL_KT = `package com.dailykhata.app.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.dailykhata.app.data.*
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.launch
import java.time.LocalDate

class KhataViewModel(app: Application) : AndroidViewModel(app) {
    private val db = KhataDatabase.getInstance(app)
    val repo = KhataRepository(db.dao())

    val selectedDate = MutableStateFlow(LocalDate.now().toString())
    val transactions: StateFlow<List<TransactionEntity>> = repo.transactionsFlow
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyList())

    val openingBalances: StateFlow<Map<String, Double>> = repo.openingFlow
        .map { list -> list.associate { it.date to it.amount } }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5000), emptyMap())

    val daySummary: StateFlow<DaySummary> = combine(selectedDate, transactions, openingBalances) { d, tx, op ->
        repo.computeDaySummary(d, tx, op)
    }.stateIn(
        viewModelScope,
        SharingStarted.WhileSubscribed(5000),
        DaySummary(LocalDate.now().toString(), 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    )

    fun saveEntry(
        type: TxType,
        date: String,
        partyName: String,
        category: String?,
        description: String,
        mode: PaymentMode,
        amount: Double,
        notes: String
    ) {
        if (amount <= 0.0) return
        viewModelScope.launch {
            val voucher = repo.nextVoucherNo(type)
            repo.save(
                TransactionEntity(
                    type = type,
                    voucherNo = voucher,
                    date = date,
                    partyName = partyName.ifBlank { category ?: "Cash" },
                    category = category,
                    description = description,
                    paymentMode = mode,
                    amount = amount,
                    notes = notes
                )
            )
        }
    }

    fun deleteEntry(entry: TransactionEntity) {
        viewModelScope.launch { repo.delete(entry) }
    }

    fun saveOpeningCash(date: String, amount: Double) {
        viewModelScope.launch { repo.setOpeningCash(date, amount) }
    }
}
`;

const MAIN_ACTIVITY_KT = `package com.dailykhata.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.dailykhata.app.data.*
import com.dailykhata.app.ui.KhataViewModel
import com.dailykhata.app.util.ReportExporter
import java.time.LocalDate

private val GreenReceipt = Color(0xFF15803D)
private val RedPayment = Color(0xFFDC2626)
private val BlueReport = Color(0xFF1D4ED8)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme(
                colorScheme = lightColorScheme(
                    primary = BlueReport,
                    secondary = GreenReceipt,
                    error = RedPayment
                )
            ) {
                DailyKhataApp()
            }
        }
    }
}

@Composable
fun DailyKhataApp(vm: KhataViewModel = viewModel()) {
    var tab by remember { mutableIntStateOf(0) }
    val summary by vm.daySummary.collectAsState()
    val entries by vm.transactions.collectAsState()
    val context = LocalContext.current

    Scaffold(
        bottomBar = {
            NavigationBar {
                NavigationBarItem(selected = tab == 0, onClick = { tab = 0 }, icon = { Icon(Icons.Default.Home, null) }, label = { Text(stringResource(R.string.nav_home)) })
                NavigationBarItem(selected = tab == 1, onClick = { tab = 1 }, icon = { Icon(Icons.Default.ArrowDownward, null, tint = GreenReceipt) }, label = { Text(stringResource(R.string.nav_receipt)) })
                NavigationBarItem(selected = tab == 2, onClick = { tab = 2 }, icon = { Icon(Icons.Default.ArrowUpward, null, tint = RedPayment) }, label = { Text(stringResource(R.string.nav_payment)) })
                NavigationBarItem(selected = tab == 3, onClick = { tab = 3 }, icon = { Icon(Icons.Default.ReceiptLong, null, tint = RedPayment) }, label = { Text(stringResource(R.string.nav_expense)) })
                NavigationBarItem(selected = tab == 4, onClick = { tab = 4 }, icon = { Icon(Icons.Default.Assessment, null, tint = BlueReport) }, label = { Text(stringResource(R.string.nav_reports)) })
            }
        }
    ) { padding ->
        Box(modifier = Modifier.padding(padding).fillMaxSize()) {
            when (tab) {
                0 -> DashboardScreen(summary)
                1 -> EntryScreen(TxType.RECEIPT, GreenReceipt, entries.filter { it.type == TxType.RECEIPT }, vm)
                2 -> EntryScreen(TxType.PAYMENT, RedPayment, entries.filter { it.type == TxType.PAYMENT }, vm)
                3 -> EntryScreen(TxType.EXPENSE, RedPayment, entries.filter { it.type == TxType.EXPENSE }, vm)
                4 -> ReportsScreen(
                    summary = summary,
                    entries = entries,
                    onExportPdf = {
                        val file = ReportExporter.exportPdf(context, "Daily Khata", "Cash Report", summary, entries)
                        ReportExporter.shareFile(context, file, "application/pdf")
                    },
                    onExportCsv = {
                        val file = ReportExporter.exportCsvForExcel(context, entries, "DailyKhata_\${summary.date}.csv")
                        ReportExporter.shareFile(context, file, "text/csv")
                    }
                )
            }
        }
    }
}

@Composable
private fun DashboardScreen(summary: DaySummary) {
    LazyColumn(
        contentPadding = PaddingValues(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        item {
            Text("Daily Khata", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        }
        item { SummaryCard(stringResource(R.string.closing_cash), summary.closingCash, BlueReport) }
        item { SummaryCard(stringResource(R.string.opening_cash), summary.openingCash, Color(0xFF334155)) }
        item { SummaryCard(stringResource(R.string.cash_receipt), summary.cashReceipt, GreenReceipt) }
        item { SummaryCard(stringResource(R.string.cash_payment), summary.cashPayment, RedPayment) }
        item { SummaryCard(stringResource(R.string.expenses), summary.cashExpense, RedPayment) }
        item { SummaryCard(stringResource(R.string.monthly_receipt), summary.monthlyReceipt, GreenReceipt) }
        item { SummaryCard(stringResource(R.string.monthly_payment), summary.monthlyPayment, RedPayment) }
    }
}

@Composable
private fun SummaryCard(label: String, value: Double, color: Color) {
    ElevatedCard(modifier = Modifier.fillMaxWidth()) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(label, style = MaterialTheme.typography.labelLarge, color = Color.Gray)
            Spacer(Modifier.height(4.dp))
            Text("₹\${"%.2f".format(value)}", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold, color = color)
        }
    }
}

@Composable
private fun EntryScreen(
    type: TxType,
    accent: Color,
    itemsList: List<TransactionEntity>,
    vm: KhataViewModel
) {
    var party by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var amount by remember { mutableStateOf("") }
    var mode by remember { mutableStateOf(PaymentMode.CASH) }
    var category by remember { mutableStateOf(ExpenseCategories.all.first()) }

    LazyColumn(contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        item {
            OutlinedTextField(value = party, onValueChange = { party = it }, label = { Text("Party / Name") }, modifier = Modifier.fillMaxWidth())
        }
        if (type == TxType.EXPENSE) {
            item {
                OutlinedTextField(value = category, onValueChange = { category = it }, label = { Text("Expense Category") }, modifier = Modifier.fillMaxWidth())
            }
        }
        item {
            OutlinedTextField(value = desc, onValueChange = { desc = it }, label = { Text("Particulars / Description") }, modifier = Modifier.fillMaxWidth())
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                PaymentMode.entries.forEach { m ->
                    FilterChip(selected = mode == m, onClick = { mode = m }, label = { Text(m.name) })
                }
            }
        }
        item {
            OutlinedTextField(value = amount, onValueChange = { amount = it }, label = { Text("Amount ₹") }, modifier = Modifier.fillMaxWidth())
        }
        item {
            Button(
                onClick = {
                    val amt = amount.toDoubleOrNull() ?: return@Button
                    vm.saveEntry(type, LocalDate.now().toString(), party, if (type == TxType.EXPENSE) category else null, desc, mode, amt, "")
                    party = ""; desc = ""; amount = ""
                },
                colors = ButtonDefaults.buttonColors(containerColor = accent),
                modifier = Modifier.fillMaxWidth().height(52.dp)
            ) {
                Text("Save Entry", fontWeight = FontWeight.Bold)
            }
        }
        items(itemsList) { entry ->
            ListItem(
                headlineContent = { Text("\${entry.partyName} · \${entry.voucherNo}") },
                supportingContent = { Text("\${entry.date} · \${entry.paymentMode.name} · \${entry.description}") },
                trailingContent = { Text("₹\${entry.amount}", color = accent, fontWeight = FontWeight.Bold) }
            )
            HorizontalDivider()
        }
    }
}

@Composable
private fun ReportsScreen(
    summary: DaySummary,
    entries: List<TransactionEntity>,
    onExportPdf: () -> Unit,
    onExportCsv: () -> Unit
) {
    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Text("Reports & Export", style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
        SummaryCard("Closing Cash", summary.closingCash, BlueReport)
        Button(onClick = onExportPdf, modifier = Modifier.fillMaxWidth().height(48.dp)) {
            Text(stringResource(R.string.export_pdf))
        }
        OutlinedButton(onClick = onExportCsv, modifier = Modifier.fillMaxWidth().height(48.dp)) {
            Text(stringResource(R.string.export_csv))
        }
        Text("Total Entries: \${entries.size}", style = MaterialTheme.typography.bodyMedium)
    }
}
`;

const GITHUB_ACTIONS_APK_YML = `name: Build Android APK

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.9'

      - name: Build Debug APK
        run: gradle assembleDebug

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: DailyKhata-APK
          path: app/build/outputs/apk/debug/app-debug.apk
`;

const README_MD = `# Daily Khata – Native Android App (Kotlin + Jetpack Compose + Room)

## Included Architecture
- **Kotlin + Jetpack Compose + Material 3** UI
- **Room Database (SQLite)** offline storage (\`daily_khata.db\`)
- **Accounting Rules Engine** (\`KhataRepository.kt\`) — Cash-only balance calculation; UPI/Bank excluded from physical cash balance; manual or auto carry-forward opening cash
- **Hindi & English** string resources (\`values/strings.xml\` & \`values-hi/strings.xml\`)
- **PDF & Excel (CSV)** export via \`PdfDocument\` & \`FileProvider\`
- **JSON Backup & Restore** via Gson
- **GitHub Actions workflow** (\`.github/workflows/build-apk.yml\`) for automatic cloud APK building

## Build APK Instructions
### Option 1: Free Cloud APK Build (No Android Studio Needed)
1. Upload this unzipped folder to a new GitHub repository.
2. Open the **Actions** tab and run **Build Android APK**.
3. Download \`DailyKhata-APK\` (\`app-debug.apk\`) and share it directly on **WhatsApp**.

### Option 2: Android Studio (Recommended)
1. Unzip this folder and open it in **Android Studio Ladybug (2024.2+)**.
2. Allow Gradle to sync (requires JDK 17).
3. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
4. Find the APK at \`app/build/outputs/apk/debug/app-debug.apk\` and send it via WhatsApp.

### Option 3: Command Line (Gradle)
\`\`\`bash
cd DailyKhata-Android
gradle wrapper --gradle-version 8.9
./gradlew assembleDebug
\`\`\`

### Option 4: Install on Phone Right Now Without Building an APK
Open the live **Daily Khata** link in **Chrome on Android**, tap **⋮ → Install app / Add to Home screen** — it works completely offline!
`;

export async function downloadAndroidSourceZip(): Promise<void> {
  const zip = new JSZip();
  zip.file('settings.gradle.kts', SETTINGS_GRADLE);
  zip.file('build.gradle.kts', ROOT_BUILD_GRADLE);
  zip.file('README.md', README_MD);
  zip.file('.github/workflows/build-apk.yml', GITHUB_ACTIONS_APK_YML);
  zip.file('app/build.gradle.kts', APP_BUILD_GRADLE);
  zip.file('app/proguard-rules.pro', '# Keep Room & Gson models\n-keep class com.dailykhata.app.data.** { *; }\n');
  zip.file('app/src/main/AndroidManifest.xml', MANIFEST_XML);
  zip.file('app/src/main/res/xml/file_paths.xml', FILE_PATHS_XML);
  zip.file('app/src/main/res/values/strings.xml', STRINGS_EN);
  zip.file('app/src/main/res/values-hi/strings.xml', STRINGS_HI);
  zip.file(`${PACKAGE_PATH}/data/Entities.kt`, ENTITIES_KT);
  zip.file(`${PACKAGE_PATH}/data/KhataDao.kt`, DAO_KT);
  zip.file(`${PACKAGE_PATH}/data/KhataDatabase.kt`, DATABASE_KT);
  zip.file(`${PACKAGE_PATH}/data/KhataRepository.kt`, REPOSITORY_KT);
  zip.file(`${PACKAGE_PATH}/util/ReportExporter.kt`, EXPORT_UTIL_KT);
  zip.file(`${PACKAGE_PATH}/ui/KhataViewModel.kt`, VIEWMODEL_KT);
  zip.file(`${PACKAGE_PATH}/MainActivity.kt`, MAIN_ACTIVITY_KT);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'DailyKhata-Android-Kotlin-Compose.zip';
  a.click();
  URL.revokeObjectURL(url);
}
