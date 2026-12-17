"""Description of this module."""
from django.urls import path
from articles import views
from articles.views import ArticleListView
from articles.views import ArticleDetailView
from articles.views import CreatePostView
from articles.views import ArticleUpdate
from articles.views import ArticleDelete
from articles.views import ArticleAboutView



urlpatterns = [
    path('', ArticleListView.as_view(), name='index'),
    path('article/<int:pk>', ArticleDetailView.as_view(), name='detail'),
    path('create/', CreatePostView.as_view(), name='create'),
    path('create/<int:pk>/', ArticleUpdate.as_view(), name='article_edit'),
    path('delete/<int:pk>/', ArticleDelete.as_view(), name='delete'),
    path('about/', ArticleAboutView.as_view(), name='about'),
    path('contact', views.contact, name='contact'),
]
