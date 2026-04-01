from polling.consumers import GameConsumer, HostConsumer
from django.urls import path

websocket_urlpatterns = [
    path("ws/games/<str:pin>/", GameConsumer.as_asgi()),
    path("ws/host/<str:pin>/", HostConsumer.as_asgi()),
]