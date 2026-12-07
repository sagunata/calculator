package main

import (
	"flag"
	"io/fs"
	"log"
	"net/http"
	"os"
	"time"

	"calculator/internal/api"
)

func main() {
	addr := flag.String("addr", "127.0.0.1:8080", "HTTP listen address")
	static := flag.String("static", "", "optional built frontend directory containing index.html")
	flag.Parse()

	var frontend fs.FS
	if *static != "" {
		frontend = os.DirFS(*static)
		index, err := fs.Stat(frontend, "index.html")
		if err != nil || !index.Mode().IsRegular() {
			log.Fatalf("could not find index.html in frontend directory %q", *static)
		}
	}

	server := &http.Server{
		Addr:              *addr,
		Handler:           api.Handler(frontend),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       10 * time.Second,
		WriteTimeout:      15 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	log.Printf("Serving calculator on %s", *addr)
	log.Fatal(server.ListenAndServe())
}
