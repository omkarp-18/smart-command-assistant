package com.smartcommand;

import com.google.gson.Gson;
import java.io.BufferedReader;
import java.io.IOException;
import java.io.PrintWriter;
import javax.servlet.ServletException;
import javax.servlet.annotation.WebServlet;
import javax.servlet.http.HttpServlet;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;

@WebServlet("/process-command")
public class CommandServlet extends HttpServlet {
    private static final long serialVersionUID = 1L;
    private final Gson gson = new Gson();

    static class CommandRequest {
        String command;
    }

    static class CommandResponse {
        String action;
        String message;
        String url;
    }

    @Override
    protected void doPost(HttpServletRequest request, HttpServletResponse response)
            throws ServletException, IOException {

        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = request.getReader()) {
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
        }

        CommandRequest cmdReq = gson.fromJson(sb.toString(), CommandRequest.class);
        String command = cmdReq != null && cmdReq.command != null ? cmdReq.command.trim().toLowerCase() : "";

        CommandResponse cmdRes = processCommand(command);

        try (PrintWriter out = response.getWriter()) {
            out.print(gson.toJson(cmdRes));
            out.flush();
        }
    }

    private CommandResponse processCommand(String command) {
        CommandResponse res = new CommandResponse();

        if (command.startsWith("open youtube")) {
            res.action = "REDIRECT";
            res.url = "https://www.youtube.com";
        } else if (command.startsWith("open google")) {
            res.action = "REDIRECT";
            res.url = "https://www.google.com";
        } else if (command.startsWith("search ")) {
            String query = command.substring(7).trim();
            res.action = "REDIRECT";
            res.url = "https://www.google.com/search?q=" + query.replace(" ", "+");
        } else if (command.startsWith("calculate ")) {
            String expression = command.substring(10).trim();
            try {
                double result = evaluateMath(expression);
                res.action = "DISPLAY";
                res.message = "The result is " + result;
            } catch (Exception e) {
                res.action = "ERROR";
                res.message = "Could not calculate expression. Please use simple math like '5 + 5'.";
            }
        } else if (command.equals("time") || command.equals("what time is it")) {
            res.action = "DISPLAY";
            res.message = "The current server time is " + new java.util.Date().toString();
        } else if (command.equals("help")) {
            res.action = "DISPLAY";
            res.message = "You can say: 'open youtube', 'search <query>', 'calculate 5 + 5', or 'time'.";
        } else {
            res.action = "ERROR";
            res.message = "Command not recognized. Type 'help' for available commands.";
        }
        return res;
    }

    private double evaluateMath(String expression) {
        expression = expression.replaceAll("\\s+", "");
        if (expression.contains("+")) {
            String[] parts = expression.split("\\+");
            return Double.parseDouble(parts[0]) + Double.parseDouble(parts[1]);
        } else if (expression.contains("-")) {
            String[] parts = expression.split("-");
            return Double.parseDouble(parts[0]) - Double.parseDouble(parts[1]);
        } else if (expression.contains("*")) {
            String[] parts = expression.split("\\*");
            return Double.parseDouble(parts[0]) * Double.parseDouble(parts[1]);
        } else if (expression.contains("/")) {
            String[] parts = expression.split("/");
            return Double.parseDouble(parts[0]) / Double.parseDouble(parts[1]);
        }
        return Double.parseDouble(expression);
    }
}
