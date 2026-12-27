/* Preview a local Flutter debug bundle. Linux x86_64, Flutter 3.50.4, GTK 3.
 * When the desktop SDK headers are available, compile with -DWITH_HEADERS. */
#define _POSIX_C_SOURCE 200809L
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#ifdef WITH_HEADERS
#include <flutter_linux/flutter_linux.h>
#else
/* Public ABI subset. All structures stay opaque. */
typedef struct _FlApplication FlApplication;
typedef struct _FlView FlView;
typedef struct _GApplication GApplication;
typedef struct _GtkApplication GtkApplication;
typedef struct _GtkWidget GtkWidget;
typedef struct _GtkWindow GtkWindow;
typedef struct _GtkContainer GtkContainer;
typedef void (*GCallback)(void);
typedef struct _GClosure GClosure;
enum { G_APPLICATION_NON_UNIQUE = 32 };
extern FlApplication *fl_application_new(const char *, unsigned);
extern int g_application_run(GApplication *, int, char **);
extern void g_application_quit(GApplication *);
extern void g_object_unref(void *);
extern unsigned long g_signal_connect_data(void *, const char *, GCallback,
                                           void *, void (*)(void *, GClosure *), unsigned);
extern unsigned g_timeout_add_seconds(unsigned, int (*)(void *), void *);
extern GtkWidget *gtk_application_window_new(GtkApplication *);
extern void gtk_window_set_default_size(GtkWindow *, int, int);
extern void gtk_window_set_title(GtkWindow *, const char *);
extern void gtk_container_add(GtkContainer *, GtkWidget *);
extern void gtk_widget_grab_focus(GtkWidget *);
#endif

static int width = 360, height = 720, received_frame;

static const char *title = "Flutter preview";
static const char *ready;

static int startup_limit(void *app) {
    if (!received_frame) {
        fputs("No first frame within 30 seconds. Check GTK, renderer and assets.\n", stderr);
        g_application_quit((GApplication *)app);
    }
    return 0;
}

static void on_first_frame(FlView *view, void *data) {
    (void)data;
    if (received_frame) return;
    received_frame = 1;
    gtk_widget_grab_focus((GtkWidget *)view);
    if (ready) {
        FILE *out = fopen(ready, "wx");
        if (!out || fputs("Flutter", out) < 0 || fclose(out)) {
            perror("Could not notify the private display");
            exit(1);
        }
    }
}

static GtkWindow *create_window(FlApplication *app, FlView *view, void *data) {
    (void)data;
    GtkWindow *window = (GtkWindow *)gtk_application_window_new((GtkApplication *)app);
    gtk_window_set_default_size(window, width, height);
    gtk_window_set_title(window, title);
    gtk_container_add((GtkContainer *)window, (GtkWidget *)view);
    g_signal_connect_data(view, "first-frame", (GCallback)on_first_frame, NULL, NULL, 0);
    return window;
}

static int dimension(const char *value) {
    char *end;
    long n = strtol(value, &end, 10);
    return (*end || n < 1 || n > 8192) ? 0 : (int)n;
}

int main(int argc, char **argv) {
    if (argc >= 3) {
        width = dimension(argv[1]);
        height = dimension(argv[2]);
    }
    if (argc >= 4) title = argv[3];
    if (argc == 5 && getenv("PRIVATE_XVFB")) ready = argv[4];
    if (argc == 2 || argc > 5 || (argc == 5 && !ready) || !width || !height || !*title) {
        fputs("Usage: preview [width height [title]]\n", stderr);
        return 2;
    }
    const char *renderer = getenv("FLUTTER_LINUX_RENDERER");
    int software = renderer && !strcmp(renderer, "software");
    if (setenv("FLUTTER_ENGINE_SWITCHES", software ? "3" : "2", 1)
        || setenv("FLUTTER_ENGINE_SWITCH_1", "disable-vm-service", 1)
        || setenv("FLUTTER_ENGINE_SWITCH_2", "disable-vm-service-publication", 1)
        || (software && setenv("FLUTTER_ENGINE_SWITCH_3", "enable-impeller=false", 1))) {
        perror("Could not configure the engine");
        return 1;
    }
    FlApplication *app = fl_application_new("org.designlab.Preview", G_APPLICATION_NON_UNIQUE);
    if (!app) return 1;
    g_signal_connect_data(app, "create-window", (GCallback)create_window, NULL, NULL, 0);
    g_timeout_add_seconds(30, startup_limit, app);
    char *args[] = { argv[0], NULL };
    int result = g_application_run((GApplication *)app, 1, args);
    g_object_unref(app);
    return result ? result : !received_frame;
}
