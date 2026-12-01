FROM eclipse-temurin:17-jdk
COPY target/*.jar app.jar
COPY liveasyhomes_firebase.json /app/liveasyhomes_firebase.json
ENTRYPOINT ["java", "-jar", "/app.jar"]