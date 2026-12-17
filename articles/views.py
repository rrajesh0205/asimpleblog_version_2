from django.views.generic import ListView, DetailView, CreateView, UpdateView, DeleteView
from django.urls import reverse_lazy
from .models import Article
from .forms import PostForm
from django.shortcuts import render

class ArticleListView(ListView):
    model = Article
    template_name = 'index.html'


class ArticleDetailView(DetailView):
    model = Article
    template_name = 'detail.html'


class CreatePostView(CreateView):  # new
    model = Article
    form_class = PostForm
    template_name = 'create.html'
    success_url = reverse_lazy('index')


class ArticleUpdate(UpdateView):
    model = Article
    form_class = PostForm
    template_name = 'create.html'
    success_url = reverse_lazy('index')

class ArticleDelete(DeleteView):
    model = Article
    template_name = 'delete.html'
    success_url = reverse_lazy('index')

class ArticleAboutView(ListView):
    model = Article
    template_name = 'about.html'

def contact(request):
    return render(request, 'contact.html')
