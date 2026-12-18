package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"syscall"
	"time"
	"unsafe"
)

//go:embed web/index.html
var indexHTML []byte

//go:embed web/style.css
var styleCSS []byte

//go:embed web/app.js
var appJS []byte

//go:embed data/*.txt
var dataFS embed.FS

type CompareRequest struct {
	Text1 string `json:"text1"`
	Text2 string `json:"text2"`
	Mode  string `json:"mode"`
}

type CompareResponse struct {
	Similarity float64 `json:"similarity"`
	IterTimeMs float64 `json:"iterTimeMs"`
	RecTimeMs  float64 `json:"recTimeMs"`
	N          int     `json:"n"`
	M          int     `json:"m"`
}

var closeTimer *time.Timer

func bacaInputTeks(r *http.Request) CompareRequest {
	var req CompareRequest
	json.NewDecoder(r.Body).Decode(&req)
	return req
}

func minFloat(vals []float64) float64 {
	var i int
	var m float64
	m = vals[0]
	for i = 1; i < len(vals); i++ {
		if vals[i] < m {
			m = vals[i]
		}
	}
	return m
}

func ukurLCSIteratif(teks1 string, teks2 string) (int, float64) {
	var mulai int64
	var panjangLCS, k, ulang int
	var t0, t float64
	var sampel []float64

	mulai = waktuSekarang()
	panjangLCS = LCSNormal(teks1, teks2)
	t0 = selisihMs(mulai)

	if t0 < 5.0 {
		ulang = 4
	} else {
		ulang = 2
	}

	sampel = append(sampel, t0)
	for k = 0; k < ulang; k++ {
		mulai = waktuSekarang()
		panjangLCS = LCSNormal(teks1, teks2)
		t = selisihMs(mulai)
		sampel = append(sampel, t)
	}
	return panjangLCS, minFloat(sampel)
}

func ukurLCSRekursif(teks1 string, teks2 string) (int, float64) {
	var n, m, panjangLCS, k, ulang int
	var mulai int64
	var t0, t float64
	var sampel []float64

	n = len(teks1)
	m = len(teks2)

	ResetSimpan(n, m)
	mulai = waktuSekarang()
	panjangLCS = LCSRekursi(teks1, teks2, n, m)
	t0 = selisihMs(mulai)

	if t0 < 5.0 {
		ulang = 4
	} else {
		ulang = 2
	}

	sampel = append(sampel, t0)
	for k = 0; k < ulang; k++ {
		ResetSimpan(n, m)
		mulai = waktuSekarang()
		panjangLCS = LCSRekursi(teks1, teks2, n, m)
		t = selisihMs(mulai)
		sampel = append(sampel, t)
	}
	return panjangLCS, minFloat(sampel)
}

func bandingkanDuaTeks(teks1 string, teks2 string, mode string) CompareResponse {
	var resp CompareResponse
	var panjangLCS int

	resp.N = len(teks1)
	resp.M = len(teks2)
	resp.IterTimeMs = -1.0
	resp.RecTimeMs = -1.0

	if mode != "rec" {
		panjangLCS, resp.IterTimeMs = ukurLCSIteratif(teks1, teks2)
	}
	if mode != "iter" {
		panjangLCS, resp.RecTimeMs = ukurLCSRekursif(teks1, teks2)
	}
	resp.Similarity = HitungKemiripan(panjangLCS, resp.N, resp.M)
	return resp
}

func handleCompare(w http.ResponseWriter, r *http.Request) {
	if closeTimer != nil {
		closeTimer.Stop()
	}
	var req CompareRequest
	var resp CompareResponse
	req = bacaInputTeks(r)
	resp = bandingkanDuaTeks(req.Text1, req.Text2, req.Mode)
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(resp)
}

func handleClosing(w http.ResponseWriter, r *http.Request) {
	if closeTimer != nil {
		closeTimer.Stop()
	}
	closeTimer = time.AfterFunc(3*time.Second, func() {
		os.Exit(0)
	})
	w.WriteHeader(http.StatusNoContent)
}

func jalankanWeb() {
	http.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		if closeTimer != nil {
			closeTimer.Stop()
		}
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(indexHTML)
	})
	http.HandleFunc("/style.css", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/css; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(styleCSS)
	})
	http.HandleFunc("/app.js", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/javascript; charset=utf-8")
		w.Header().Set("Cache-Control", "no-store")
		w.Write(appJS)
	})
	http.Handle("/data/", http.FileServer(http.FS(dataFS)))
	http.HandleFunc("/api/compare", handleCompare)
	http.HandleFunc("/api/closing", handleClosing)

	fmt.Println("Server berjalan di http://127.0.0.1:8080")
	if os.Getenv("NO_BROWSER") == "" {
		exec.Command("rundll32", "url.dll,FileProtocolHandler", "http://127.0.0.1:8080").Start()
	}
	http.ListenAndServe("127.0.0.1:8080", nil)
}

var kernel32 = syscall.NewLazyDLL("kernel32.dll")
var procQPC = kernel32.NewProc("QueryPerformanceCounter")
var procQPF = kernel32.NewProc("QueryPerformanceFrequency")
var qpcFreq int64

func waktuSekarang() int64 {
	var c int64
	if qpcFreq == 0 {
		procQPF.Call(uintptr(unsafe.Pointer(&qpcFreq)))
	}
	procQPC.Call(uintptr(unsafe.Pointer(&c)))
	return c
}

func selisihMs(mulai int64) float64 {
	return float64(waktuSekarang()-mulai) * 1000.0 / float64(qpcFreq)
}
