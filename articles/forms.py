from django import forms
from .models import Article


class PostForm(forms.ModelForm):

    class Meta:
        model = Article
        fields = ('title', 'body', 'img')
        labels = {'title': 'Give some title to this post', 'body': 'Brief description of the post', 'img': 'Any Image related to the Content'}
