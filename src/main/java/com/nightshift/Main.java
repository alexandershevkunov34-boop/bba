package com.nightshift;

import javafx.application.Application;
import javafx.scene.Scene;
import javafx.scene.web.WebView;
import javafx.stage.Stage;
import java.net.URL;

public class Main extends Application {
    @Override
    public void start(Stage stage) {
        WebView view = new WebView();
        view.setContextMenuEnabled(false);
        view.getEngine().setJavaScriptEnabled(true);
        URL page = getClass().getResource("/game/index.html");
        if (page == null) throw new IllegalStateException("Game files are missing.");
        view.getEngine().load(page.toExternalForm());
        stage.setTitle("Ночная смена: Бабайки Online");
        stage.setMinWidth(900);
        stage.setMinHeight(620);
        stage.setScene(new Scene(view, 1100, 720));
        stage.show();
    }
    public static void main(String[] args) { launch(args); }
}
