package main

func main() {
	jalankanWeb()
}

const MAX = 10001

var tabel [MAX][MAX]int
var simpan [MAX][MAX]int

func LCSNormal(teks1 string, teks2 string) int {
	var n, m, i, j int
	n = len(teks1)
	m = len(teks2)

	for i = 0; i <= n; i++ {
		tabel[i][0] = 0
	}
	for j = 0; j <= m; j++ {
		tabel[0][j] = 0
	}

	for i = 1; i <= n; i++ {
		for j = 1; j <= m; j++ {
			if teks1[i-1] == teks2[j-1] {
				tabel[i][j] = tabel[i-1][j-1] + 1
			} else if tabel[i-1][j] > tabel[i][j-1] {
				tabel[i][j] = tabel[i-1][j]
			} else {
				tabel[i][j] = tabel[i][j-1]
			}
		}
	}

	return tabel[n][m]
}

func ResetSimpan(n int, m int) {
	var i, j int
	for i = 0; i <= n; i++ {
		for j = 0; j <= m; j++ {
			simpan[i][j] = -1
		}
	}
}

func LCSRekursi(teks1 string, teks2 string, i int, j int) int {
	var atas, kiri, hasil int

	if i == 0 || j == 0 {
		return 0
	}
	if simpan[i][j] != -1 {
		return simpan[i][j]
	}

	if teks1[i-1] == teks2[j-1] {
		hasil = 1 + LCSRekursi(teks1, teks2, i-1, j-1)
	} else {
		atas = LCSRekursi(teks1, teks2, i-1, j)
		kiri = LCSRekursi(teks1, teks2, i, j-1)
		if atas > kiri {
			hasil = atas
		} else {
			hasil = kiri
		}
	}

	simpan[i][j] = hasil
	return hasil
}

func HitungKemiripan(totalPanjang int, n int, m int) float64 {
	var maks int
	if n >= m {
		maks = n
	} else {
		maks = m
	}
	if maks == 0 {
		return 0.0
	}
	return (float64(totalPanjang) / float64(maks)) * 100.0
}
