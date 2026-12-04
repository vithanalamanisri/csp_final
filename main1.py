# ============================================
# SAFEHER+ - FLASK BACKEND (BEST VERSION)
# Optimized for Python 3.11+ | No pandas needed
# Works perfectly on Render
# ============================================

from flask import Flask, request, jsonify, send_file, send_from_directory
from flask_cors import CORS
from datetime import datetime, timedelta
import json
import os
from collections import Counter
import io
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from pathlib import Path
import logging
import random
import re

# ============================================
# FLASK APP CONFIGURATION
# ============================================

BASE_DIR = Path(__file__).parent.absolute()

app = Flask(__name__, 
            static_folder=str(BASE_DIR),
            static_url_path='')
CORS(app)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

print("=" * 60)
print("🚀 SafeHer+ Backend Server Starting...")
print("=" * 60)
print(f"📂 Working Directory: {os.getcwd()}")
print(f"📂 Base Directory: {BASE_DIR}")
print("=" * 60)

# ============================================
# SERVE ALL HTML FILES
# ============================================

@app.route('/')
def index():
    try:
        return send_from_directory(str(BASE_DIR), 'index.html')
    except Exception as e:
        logger.error(f"Error serving index.html: {e}")
        return create_error_page("index.html not found")

@app.route('/<path:filename>')
def serve_all_files(filename):
    try:
        # Check if file exists in root
        file_path = BASE_DIR / filename
        if file_path.exists() and file_path.is_file():
            return send_from_directory(str(BASE_DIR), filename)
        
        # Try with .html extension
        html_path = BASE_DIR / f"{filename}.html"
        if html_path.exists():
            return send_from_directory(str(BASE_DIR), f"{filename}.html")
        
        # Try static folders
        for folder in ['css', 'js', 'images', 'icons', 'assets']:
            folder_path = BASE_DIR / folder / filename
            if folder_path.exists():
                return send_from_directory(str(BASE_DIR / folder), filename)
        
        logger.warning(f"File not found: {filename}")
        return create_error_page(f"File '{filename}' not found"), 404
        
    except Exception as e:
        logger.error(f"Error serving {filename}: {e}")
        return create_error_page(f"Error: {str(e)}"), 500

@app.route('/css/<path:filename>')
def serve_css(filename):
    css_dir = BASE_DIR / 'css'
    if css_dir.exists():
        return send_from_directory(str(css_dir), filename)
    return create_error_page("CSS folder not found"), 404

@app.route('/js/<path:filename>')
def serve_js(filename):
    js_dir = BASE_DIR / 'js'
    if js_dir.exists():
        return send_from_directory(str(js_dir), filename)
    return create_error_page("JS folder not found"), 404

@app.route('/images/<path:filename>')
def serve_images(filename):
    images_dir = BASE_DIR / 'images'
    if images_dir.exists():
        return send_from_directory(str(images_dir), filename)
    return create_error_page("Images folder not found"), 404

def create_error_page(message):
    return f"""
    <!DOCTYPE html>
    <html>
    <head><title>SafeHer+</title>
    <style>
        body {{ font-family: Arial, sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background: #f5f5f5; }}
        .error-box {{ background: white; padding: 40px; border-radius: 20px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); text-align: center; max-width: 500px; }}
        .error-box h1 {{ color: #E91E63; margin-bottom: 10px; }}
        .error-box p {{ color: #666; }}
        .error-box .emoji {{ font-size: 60px; }}
        .error-box .path {{ background: #f0f0f0; padding: 8px 16px; border-radius: 8px; font-family: monospace; font-size: 14px; }}
        .error-box .btn {{ display: inline-block; margin-top: 16px; padding: 10px 30px; background: #E91E63; color: white; border-radius: 40px; text-decoration: none; }}
    </style>
    </head>
    <body>
        <div class="error-box">
            <div class="emoji">📁</div>
            <h1>File Not Found</h1>
            <p>SafeHer+ is looking for your file:</p>
            <div class="path">{message}</div>
            <p style="margin-top: 16px; font-size: 14px;">Make sure all HTML files are in the root directory.</p>
            <a href="/" class="btn">Go to Home</a>
        </div>
    </body>
    </html>
    """

# ============================================
# MOCK DATA STORAGE
# ============================================

USE_MOCK_DATA = os.environ.get('USE_MOCK_DATA', 'True').lower() == 'true'

# In-memory storage
mock_db = {
    'users': {
        'mock_user_123': {
            'displayName': 'SafeHer User',
            'email': 'user@safeher.com',
            'createdAt': datetime.now().isoformat(),
            'bio': 'Safety advocate and community member',
            'phone': '+91 98765 43210',
            'location': 'Mumbai, India'
        }
    },
    'learningProgress': {
        'mock_user_123': {
            'lessonsCompleted': 3,
            'quizzesPassed': 2,
            'totalPoints': 150,
            'quizAttempted': True
        }
    },
    'streaks': {
        'mock_user_123': {
            'days': 12,
            'lastActive': datetime.now().isoformat()
        }
    },
    'userSettings': {
        'mock_user_123': {
            'darkMode': False,
            'notifications': {
                'email_notifications': True,
                'community_updates': True,
                'push_notifications': False,
                'sos_alerts': True
            }
        }
    },
    'safetyScores': {
        'mock_user_123': {
            'score': 75,
            'level': 'Good',
            'updatedAt': datetime.now().isoformat(),
            'factors': {
                'incident_score': 70,
                'learning_score': 80,
                'review_score': 60,
                'community_score': 85,
                'streak_score': 90
            }
        }
    },
    'incidents': [],
    'safetyReviews': [],
    'forumPosts': [],
    'forumReplies': [],
    'emergencyContacts': [],
    'travelCheckins': [],
    'achievements': [],
    'sosAlerts': [],
    'incidentPatterns': {}
}

def get_mock_collection(name):
    """Get a mock collection from memory"""
    return mock_db.get(name, [])

def add_mock_document(collection, data):
    """Add a document to a mock collection"""
    if collection not in mock_db:
        mock_db[collection] = []
    doc_id = str(len(mock_db[collection]) + 1)
    doc = {**data, 'id': doc_id}
    mock_db[collection].append(doc)
    return doc_id

def get_mock_documents(collection, field=None, value=None):
    """Get documents from a mock collection with optional filtering"""
    docs = mock_db.get(collection, [])
    if field and value is not None:
        docs = [d for d in docs if d.get(field) == value]
    return docs

# ============================================
# INCIDENT CLASSIFIER (Keyword-based)
# ============================================

class IncidentClassifier:
    def __init__(self):
        self.keywords = {
            'Harassment': [
                'touch', 'push', 'catcall', 'harass', 'inappropriate', 
                'unsafe', 'attack', 'assault', 'abuse', 'force', 'hit',
                'slap', 'kick', 'grab', 'molest', 'eve tease', 'whistle'
            ],
            'Stalking': [
                'follow', 'watch', 'stalking', 'followed', 'watching', 
                'surveillance', 'track', 'obsessed', 'waiting', 'shadow'
            ],
            'Theft': [
                'steal', 'stole', 'theft', 'rob', 'break', 'belongings', 
                'wallet', 'phone', 'money', 'purse', 'snatch', 'pickpocket'
            ],
            'Domestic Violence': [
                'partner', 'husband', 'wife', 'spouse', 'domestic', 'control', 
                'home', 'family', 'relationship', 'abuse at home', 'marriage'
            ],
            'Cyber Abuse': [
                'email', 'message', 'online', 'cyber', 'abusive', 'leaked', 
                'comments', 'social media', 'instagram', 'facebook', 'whatsapp',
                'troll', 'threat online', 'hack', 'privacy'
            ]
        }
        self.categories = list(self.keywords.keys())
    
    def classify(self, text):
        text_lower = text.lower()
        scores = {}
        for category, words in self.keywords.items():
            score = sum(1 for w in words if w in text_lower)
            if score > 0:
                scores[category] = score
        
        if scores:
            return max(scores, key=scores.get)
        return "Other"
    
    def predict_proba(self, text):
        text_lower = text.lower()
        scores = {}
        for category, words in self.keywords.items():
            score = sum(1 for w in words if w in text_lower)
            scores[category] = score
        
        total = sum(scores.values()) or 1
        return {cat: round(score / total, 3) for cat, score in scores.items()}

incident_classifier = IncidentClassifier()

# ============================================
# SAFETY SCORE CALCULATOR
# ============================================

class SafetyScoreCalculator:
    def __init__(self):
        self.weights = {
            'incidents': 0.30,
            'learning': 0.25,
            'reviews': 0.20,
            'community': 0.15,
            'streak': 0.10
        }
    
    def calculate_score(self, user_id):
        try:
            # Get incident count
            incidents = get_mock_documents('incidents', 'userId', user_id)
            incident_count = len(incidents)
            incident_score = max(0, 100 - (incident_count * 8))
            
            # Get learning progress
            progress = mock_db.get('learningProgress', {}).get(user_id, {})
            lessons_completed = progress.get('lessonsCompleted', 0)
            quizzes_passed = progress.get('quizzesPassed', 0)
            learning_score = min(100, (lessons_completed * 8) + (quizzes_passed * 15))
            
            # Get reviews
            reviews = get_mock_documents('safetyReviews', 'userId', user_id)
            review_score = min(100, len(reviews) * 8)
            
            # Get community engagement
            posts = get_mock_documents('forumPosts', 'userId', user_id)
            replies = get_mock_documents('forumReplies', 'userId', user_id)
            community_score = min(100, (len(posts) * 5) + (len(replies) * 3))
            
            # Get streak
            streak_data = mock_db.get('streaks', {}).get(user_id, {})
            streak_days = streak_data.get('days', 0)
            streak_score = min(100, streak_days * 5)
            
            # Calculate total
            total_score = (
                incident_score * self.weights['incidents'] +
                learning_score * self.weights['learning'] +
                review_score * self.weights['reviews'] +
                community_score * self.weights['community'] +
                streak_score * self.weights['streak']
            )
            
            total_score = min(100, max(0, round(total_score)))
            
            # Determine level
            if total_score >= 80:
                level = 'Excellent'
            elif total_score >= 60:
                level = 'Good'
            elif total_score >= 40:
                level = 'Fair'
            else:
                level = 'Needs Improvement'
            
            # Save to mock DB
            if user_id not in mock_db['safetyScores']:
                mock_db['safetyScores'][user_id] = {}
            mock_db['safetyScores'][user_id].update({
                'score': total_score,
                'level': level,
                'updatedAt': datetime.now().isoformat(),
                'factors': {
                    'incident_score': incident_score,
                    'learning_score': learning_score,
                    'review_score': review_score,
                    'community_score': community_score,
                    'streak_score': streak_score
                }
            })
            
            return {
                'score': total_score,
                'level': level,
                'factors': {
                    'incident_score': incident_score,
                    'learning_score': learning_score,
                    'review_score': review_score,
                    'community_score': community_score,
                    'streak_score': streak_score
                }
            }
        except Exception as e:
            logger.error(f"Error calculating safety score: {e}")
            return {'score': 50, 'level': 'Needs Improvement'}

safety_calculator = SafetyScoreCalculator()

# ============================================
# PATTERN DETECTOR
# ============================================

class PatternDetector:
    def detect_patterns(self, user_id):
        try:
            incidents = get_mock_documents('incidents', 'userId', user_id)
            
            if not incidents:
                return {
                    'unsafe_place': 'No data',
                    'unsafe_day': 'No data',
                    'unsafe_time': 'No data',
                    'common_incident': 'No data',
                    'total_incidents': 0
                }
            
            locations = []
            days = []
            types = []
            
            for incident in incidents:
                if incident.get('location'):
                    locations.append(incident['location'])
                if incident.get('type'):
                    types.append(incident['type'])
                if incident.get('date'):
                    try:
                        date_obj = datetime.fromisoformat(incident['date'])
                        days.append(date_obj.strftime('%A'))
                    except:
                        pass
            
            location_counts = Counter(locations)
            unsafe_place = location_counts.most_common(1)[0][0] if locations else 'Unknown'
            
            day_counts = Counter(days)
            unsafe_day = day_counts.most_common(1)[0][0] if days else 'Unknown'
            
            type_counts = Counter(types)
            common_incident = type_counts.most_common(1)[0][0] if types else 'Unknown'
            
            return {
                'unsafe_place': unsafe_place,
                'unsafe_day': unsafe_day,
                'unsafe_time': 'Unknown',
                'common_incident': common_incident,
                'total_incidents': len(incidents),
                'location_counts': dict(location_counts.most_common(5)),
                'day_counts': dict(day_counts.most_common(7)),
                'type_counts': dict(type_counts)
            }
        except Exception as e:
            logger.error(f"Error detecting patterns: {e}")
            return {
                'unsafe_place': 'Error',
                'unsafe_day': 'Error',
                'unsafe_time': 'Error',
                'common_incident': 'Error',
                'total_incidents': 0
            }

pattern_detector = PatternDetector()

# ============================================
# RECOMMENDATION ENGINE
# ============================================

class RecommendationEngine:
    def generate_recommendations(self, user_id):
        try:
            recommendations = []
            
            # Get user progress
            progress = mock_db.get('learningProgress', {}).get(user_id, {})
            lessons_completed = progress.get('lessonsCompleted', 0)
            
            # Get safety score
            safety_data = mock_db.get('safetyScores', {}).get(user_id, {})
            safety_score = safety_data.get('score', 0)
            
            # Check contacts
            contacts = get_mock_documents('emergencyContacts', 'userId', user_id)
            has_contacts = len(contacts) > 0
            
            # Check posts
            posts = get_mock_documents('forumPosts', 'userId', user_id)
            has_posts = len(posts) > 0
            
            # Check checkins
            checkins = get_mock_documents('travelCheckins', 'userId', user_id)
            has_checkins = len(checkins) > 0
            
            # Generate recommendations based on user activity
            if lessons_completed < 1:
                recommendations.append({
                    'icon': 'fas fa-fist-raised',
                    'title': 'Start Learning',
                    'text': 'Begin with Self-Defense Basics to build your safety knowledge',
                    'priority': 'high',
                    'action': 'lesson',
                    'actionId': 1
                })
            
            if not has_contacts:
                recommendations.append({
                    'icon': 'fas fa-phone-alt',
                    'title': 'Add Emergency Contacts',
                    'text': 'Add emergency contacts for quick access during emergencies',
                    'priority': 'high',
                    'action': 'contacts',
                    'actionId': 'safety'
                })
            
            if safety_score < 60 and safety_score > 0:
                recommendations.append({
                    'icon': 'fas fa-chart-line',
                    'title': 'Improve Safety Score',
                    'text': f'Your safety score is {safety_score}%. Complete lessons and stay active',
                    'priority': 'high',
                    'action': 'learning',
                    'actionId': None
                })
            
            if not has_posts:
                recommendations.append({
                    'icon': 'fas fa-comments',
                    'title': 'Join the Community',
                    'text': 'Share your experiences and connect with the community',
                    'priority': 'medium',
                    'action': 'community',
                    'actionId': None
                })
            
            if not has_checkins:
                recommendations.append({
                    'icon': 'fas fa-car',
                    'title': 'Use Travel Check-in',
                    'text': 'Use the travel check-in feature to stay safe on the go',
                    'priority': 'medium',
                    'action': 'checkin',
                    'actionId': None
                })
            
            if lessons_completed >= 1 and lessons_completed < 3:
                recommendations.append({
                    'icon': 'fas fa-book',
                    'title': 'Continue Learning',
                    'text': f'You\'ve completed {lessons_completed} lessons. Complete 3 to earn the Safety Learner badge',
                    'priority': 'medium',
                    'action': 'learning',
                    'actionId': None
                })
            
            if safety_score >= 70:
                recommendations.append({
                    'icon': 'fas fa-star',
                    'title': 'Advanced Training',
                    'text': 'Great job! Try the advanced self-defense techniques',
                    'priority': 'low',
                    'action': 'lesson',
                    'actionId': 2
                })
            
            # Add default recommendations if not enough
            if len(recommendations) < 4:
                default_recs = [
                    {
                        'icon': 'fas fa-brain',
                        'title': 'Take Safety Quiz',
                        'text': 'Test your safety knowledge and earn points',
                        'priority': 'medium',
                        'action': 'quiz',
                        'actionId': None
                    },
                    {
                        'icon': 'fas fa-map-marked-alt',
                        'title': 'Review Safety Places',
                        'text': 'Review safety ratings for places you visit',
                        'priority': 'medium',
                        'action': 'safety',
                        'actionId': None
                    }
                ]
                for rec in default_recs:
                    if len(recommendations) < 4 and rec not in recommendations:
                        recommendations.append(rec)
            
            return recommendations[:4]
            
        except Exception as e:
            logger.error(f"Error generating recommendations: {e}")
            return [{
                'icon': 'fas fa-info-circle',
                'title': 'Welcome to SafeHer+',
                'text': 'Complete your profile and start learning',
                'priority': 'high',
                'action': 'profile',
                'actionId': None
            }]

recommendation_engine = RecommendationEngine()

# ============================================
# WEEKLY ANALYSIS
# ============================================

class WeeklyAnalysis:
    def generate_report(self, user_id):
        try:
            user_data = mock_db.get('users', {}).get(user_id, {})
            user_name = user_data.get('displayName', 'User')
            
            incidents = get_mock_documents('incidents', 'userId', user_id)
            
            progress = mock_db.get('learningProgress', {}).get(user_id, {})
            
            safety_data = mock_db.get('safetyScores', {}).get(user_id, {})
            safety_score = safety_data.get('score', 0)
            
            achievements = get_mock_documents('achievements', 'userId', user_id)
            
            return {
                'user_name': user_name,
                'user_id': user_id,
                'date': datetime.now().strftime('%Y-%m-%d %H:%M'),
                'week_start': (datetime.now() - timedelta(days=7)).strftime('%Y-%m-%d'),
                'week_end': datetime.now().strftime('%Y-%m-%d'),
                'safety_score': safety_score,
                'total_incidents': len(incidents),
                'recent_incidents': 0,
                'lessons_completed': progress.get('lessonsCompleted', 0),
                'quizzes_passed': progress.get('quizzesPassed', 0),
                'total_points': progress.get('totalPoints', 0),
                'achievements_unlocked': len(achievements),
                'patterns': pattern_detector.detect_patterns(user_id),
                'recommendations': [
                    'Complete daily safety checklist',
                    'Review and update emergency contacts',
                    'Practice self-defense techniques weekly'
                ],
                'safety_tips': [
                    'Always trust your instincts',
                    'Keep your phone charged and carry a power bank',
                    'Share your location with trusted contacts when traveling',
                    'Be aware of your surroundings'
                ]
            }
        except Exception as e:
            logger.error(f"Error generating weekly report: {e}")
            return None

weekly_analysis = WeeklyAnalysis()

# ============================================
# API ENDPOINTS
# ============================================

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.now().isoformat(),
        'mode': 'MOCK' if USE_MOCK_DATA else 'PRODUCTION',
        'version': '2.0.0',
        'message': 'SafeHer+ API is running'
    })

@app.route('/api/classify-incident', methods=['POST'])
def classify_incident():
    try:
        data = request.get_json()
        description = data.get('description', '')
        
        if not description:
            return jsonify({'error': 'Description is required'}), 400
        
        classification = incident_classifier.classify(description)
        probabilities = incident_classifier.predict_proba(description)
        
        return jsonify({
            'classification': classification,
            'probabilities': probabilities,
            'confidence': max(probabilities.values()) if probabilities else 0.5,
            'ml_used': False
        })
    except Exception as e:
        logger.error(f"Error classifying incident: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/safety-score/<user_id>', methods=['GET'])
def get_safety_score(user_id):
    try:
        score = safety_calculator.calculate_score(user_id)
        return jsonify(score)
    except Exception as e:
        logger.error(f"Error getting safety score: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/patterns/<user_id>', methods=['GET'])
def get_patterns(user_id):
    try:
        patterns = pattern_detector.detect_patterns(user_id)
        return jsonify(patterns)
    except Exception as e:
        logger.error(f"Error getting patterns: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/recommendations/<user_id>', methods=['GET'])
def get_recommendations(user_id):
    try:
        recommendations = recommendation_engine.generate_recommendations(user_id)
        return jsonify(recommendations)
    except Exception as e:
        logger.error(f"Error getting recommendations: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/weekly-report/<user_id>', methods=['GET'])
def get_weekly_report(user_id):
    try:
        report = weekly_analysis.generate_report(user_id)
        if report:
            return jsonify(report)
        return jsonify({'error': 'Failed to generate report'}), 500
    except Exception as e:
        logger.error(f"Error getting weekly report: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/weekly-report-pdf/<user_id>', methods=['GET'])
def generate_pdf_report(user_id):
    try:
        report = weekly_analysis.generate_report(user_id)
        if not report:
            return jsonify({'error': 'Failed to generate report'}), 500
        
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(buffer, pagesize=A4, rightMargin=72, leftMargin=72, topMargin=72, bottomMargin=72)
        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#6C3CE1'),
            alignment=1
        )
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=16,
            textColor=colors.HexColor('#1E293B')
        )
        normal_style = ParagraphStyle(
            'CustomNormal',
            parent=styles['Normal'],
            fontSize=12,
            textColor=colors.HexColor('#1E293B')
        )
        
        story = []
        
        # Title
        story.append(Paragraph("SafeHer+ Weekly Safety Report", title_style))
        story.append(Spacer(1, 0.25*inch))
        
        # User Info
        story.append(Paragraph(f"User: {report.get('user_name', 'User')}", heading_style))
        story.append(Paragraph(f"Date: {report.get('date', datetime.now().strftime('%Y-%m-%d %H:%M'))}", normal_style))
        story.append(Paragraph(f"Week: {report.get('week_start', '')} to {report.get('week_end', '')}", normal_style))
        story.append(Spacer(1, 0.25*inch))
        
        # Safety Score
        story.append(Paragraph(f"Safety Score: {report.get('safety_score', 0)}%", heading_style))
        story.append(Spacer(1, 0.1*inch))
        
        # Stats Table
        data = [
            ['Metric', 'Value'],
            ['Total Incidents', str(report.get('total_incidents', 0))],
            ['Recent Incidents (7 days)', str(report.get('recent_incidents', 0))],
            ['Lessons Completed', str(report.get('lessons_completed', 0))],
            ['Quizzes Passed', str(report.get('quizzes_passed', 0))],
            ['Total Points', str(report.get('total_points', 0))],
            ['Achievements Unlocked', str(report.get('achievements_unlocked', 0))]
        ]
        
        table = Table(data, colWidths=[3*inch, 2*inch])
        table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (1, 0), colors.HexColor('#6C3CE1')),
            ('TEXTCOLOR', (0, 0), (1, 0), colors.whitesmoke),
            ('ALIGN', (0, 0), (1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (1, 0), 14),
            ('BOTTOMPADDING', (0, 0), (1, 0), 12),
            ('BACKGROUND', (0, 1), (1, -1), colors.beige),
            ('GRID', (0, 0), (1, -1), 1, colors.black),
            ('FONTSIZE', (0, 1), (1, -1), 12),
        ]))
        story.append(table)
        story.append(Spacer(1, 0.25*inch))
        
        # Recommendations
        story.append(Paragraph("Recommendations", heading_style))
        for rec in report.get('recommendations', []):
            story.append(Paragraph(f"• {rec}", normal_style))
        story.append(Spacer(1, 0.1*inch))
        
        # Safety Tips
        story.append(Paragraph("Safety Tips", heading_style))
        for tip in report.get('safety_tips', []):
            story.append(Paragraph(f"• {tip}", normal_style))
        
        # Footer
        story.append(Spacer(1, 0.5*inch))
        story.append(Paragraph(f"Report generated by SafeHer+ on {datetime.now().strftime('%Y-%m-%d %H:%M')}", normal_style))
        
        doc.build(story)
        buffer.seek(0)
        
        return send_file(
            buffer,
            mimetype='application/pdf',
            as_attachment=True,
            download_name=f'safety_report_{user_id}_{datetime.now().strftime("%Y%m%d")}.pdf'
        )
        
    except Exception as e:
        logger.error(f"Error generating PDF: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/sos-alert', methods=['POST'])
def sos_alert():
    try:
        data = request.get_json()
        user_id = data.get('userId')
        
        if not user_id:
            return jsonify({'error': 'User ID is required'}), 400
        
        # Save SOS alert
        alert_data = {
            'userId': user_id,
            'location': data.get('location'),
            'message': data.get('message', '🚨 SOS Emergency Alert!'),
            'contacts': data.get('contacts', []),
            'timestamp': datetime.now().isoformat(),
            'status': 'active'
        }
        add_mock_document('sosAlerts', alert_data)
        
        return jsonify({
            'success': True,
            'message': 'SOS alert sent successfully',
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        logger.error(f"Error in SOS alert: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user-data/<user_id>', methods=['GET'])
def get_user_data(user_id):
    try:
        user_data = mock_db.get('users', {}).get(user_id, {})
        
        if not user_data:
            # Create default user data
            user_data = {
                'displayName': 'User',
                'email': 'user@email.com',
                'createdAt': datetime.now().isoformat(),
                'bio': 'SafeHer+ user'
            }
            mock_db['users'][user_id] = user_data
        
        posts = get_mock_documents('forumPosts', 'userId', user_id)
        achievements = get_mock_documents('achievements', 'userId', user_id)
        progress = mock_db.get('learningProgress', {}).get(user_id, {})
        
        return jsonify({
            'user': user_data,
            'stats': {
                'posts': len(posts),
                'achievements': len(achievements),
                'points': progress.get('totalPoints', 0)
            }
        })
    except Exception as e:
        logger.error(f"Error getting user data: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/user-settings/<user_id>', methods=['GET', 'POST'])
def user_settings(user_id):
    try:
        if request.method == 'GET':
            settings = mock_db.get('userSettings', {}).get(user_id, {
                'darkMode': False,
                'notifications': {
                    'email_notifications': True,
                    'community_updates': True,
                    'push_notifications': False,
                    'sos_alerts': True
                }
            })
            return jsonify(settings)
        
        elif request.method == 'POST':
            data = request.get_json()
            if user_id not in mock_db['userSettings']:
                mock_db['userSettings'][user_id] = {}
            mock_db['userSettings'][user_id].update(data)
            return jsonify({'success': True, 'message': 'Settings updated'})
            
    except Exception as e:
        logger.error(f"Error in user settings: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/dashboard/<user_id>', methods=['GET'])
def get_dashboard_data(user_id):
    try:
        safety_score = safety_calculator.calculate_score(user_id)
        patterns = pattern_detector.detect_patterns(user_id)
        recommendations = recommendation_engine.generate_recommendations(user_id)
        weekly_report = weekly_analysis.generate_report(user_id)
        
        return jsonify({
            'safety_score': safety_score,
            'patterns': patterns,
            'recommendations': recommendations,
            'weekly_report': weekly_report,
            'timestamp': datetime.now().isoformat()
        })
    except Exception as e:
        logger.error(f"Error getting dashboard data: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/incident', methods=['POST'])
def create_incident():
    try:
        data = request.get_json()
        
        # Classify the incident
        description = data.get('description', '')
        classification = incident_classifier.classify(description)
        
        incident_data = {
            'userId': data.get('userId', 'mock_user_123'),
            'type': data.get('type', classification),
            'location': data.get('location', 'Unknown'),
            'description': description,
            'date': data.get('date', datetime.now().isoformat()),
            'severity': data.get('severity', 'Medium'),
            'status': 'Pending',
            'timestamp': datetime.now().isoformat(),
            'classification': classification
        }
        
        doc_id = add_mock_document('incidents', incident_data)
        
        # Recalculate safety score
        safety_calculator.calculate_score(data.get('userId', 'mock_user_123'))
        
        return jsonify({
            'success': True,
            'message': 'Incident reported successfully',
            'incidentId': doc_id,
            'classification': classification
        })
    except Exception as e:
        logger.error(f"Error creating incident: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/incidents/<user_id>', methods=['GET'])
def get_incidents(user_id):
    try:
        incidents = get_mock_documents('incidents', 'userId', user_id)
        return jsonify(incidents)
    except Exception as e:
        logger.error(f"Error getting incidents: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/review', methods=['POST'])
def create_review():
    try:
        data = request.get_json()
        review_data = {
            'userId': data.get('userId', 'mock_user_123'),
            'place': data.get('place', 'Unknown'),
            'rating': data.get('rating', 3),
            'comment': data.get('comment', ''),
            'displayName': data.get('displayName', 'Anonymous'),
            'timestamp': datetime.now().isoformat()
        }
        doc_id = add_mock_document('safetyReviews', review_data)
        return jsonify({
            'success': True,
            'message': 'Review added successfully',
            'reviewId': doc_id
        })
    except Exception as e:
        logger.error(f"Error creating review: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/reviews', methods=['GET'])
def get_reviews():
    try:
        reviews = mock_db.get('safetyReviews', [])
        return jsonify(reviews)
    except Exception as e:
        logger.error(f"Error getting reviews: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/contacts/<user_id>', methods=['GET', 'POST'])
def manage_contacts(user_id):
    try:
        if request.method == 'GET':
            contacts = get_mock_documents('emergencyContacts', 'userId', user_id)
            return jsonify(contacts)
        
        elif request.method == 'POST':
            data = request.get_json()
            contact_data = {
                'userId': user_id,
                'name': data.get('name', 'Contact'),
                'phone': data.get('phone', ''),
                'email': data.get('email', ''),
                'relation': data.get('relation', 'Emergency'),
                'timestamp': datetime.now().isoformat()
            }
            doc_id = add_mock_document('emergencyContacts', contact_data)
            return jsonify({
                'success': True,
                'message': 'Contact added successfully',
                'contactId': doc_id
            })
    except Exception as e:
        logger.error(f"Error managing contacts: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/travel-checkin', methods=['POST'])
def create_travel_checkin():
    try:
        data = request.get_json()
        checkin_data = {
            'userId': data.get('userId', 'mock_user_123'),
            'destination': data.get('destination', ''),
            'arrivalTime': data.get('arrivalTime', datetime.now().isoformat()),
            'contacts': data.get('contacts', []),
            'status': data.get('status', 'active'),
            'startTime': datetime.now().isoformat()
        }
        doc_id = add_mock_document('travelCheckins', checkin_data)
        return jsonify({
            'success': True,
            'message': 'Travel check-in started',
            'checkinId': doc_id
        })
    except Exception as e:
        logger.error(f"Error creating travel check-in: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/mark-safe', methods=['POST'])
def mark_safe():
    try:
        data = request.get_json()
        checkin_id = data.get('checkinId')
        
        # Update checkin status
        if checkin_id:
            checkins = mock_db.get('travelCheckins', [])
            for c in checkins:
                if c.get('id') == checkin_id:
                    c['status'] = 'safe'
                    c['checkedInAt'] = datetime.now().isoformat()
                    break
        
        return jsonify({
            'success': True,
            'message': 'Marked as safe successfully'
        })
    except Exception as e:
        logger.error(f"Error marking safe: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/api/anonymous-report', methods=['POST'])
def anonymous_report():
    try:
        data = request.get_json()
        report_data = {
            'anonymousId': f"anon_{datetime.now().strftime('%Y%m%d%H%M%S')}",
            'type': data.get('type', 'Other'),
            'location': data.get('location', 'Unknown'),
            'description': data.get('description', ''),
            'timestamp': datetime.now().isoformat(),
            'status': 'reported'
        }
        doc_id = add_mock_document('anonymousReports', report_data)
        return jsonify({
            'success': True,
            'message': 'Anonymous report submitted successfully',
            'reportId': doc_id
        })
    except Exception as e:
        logger.error(f"Error submitting anonymous report: {e}")
        return jsonify({'error': str(e)}), 500

# ============================================
# ERROR HANDLERS
# ============================================

@app.errorhandler(404)
def not_found(error):
    return create_error_page("Page not found"), 404

@app.errorhandler(500)
def server_error(error):
    return jsonify({'error': 'Internal server error'}), 500

# ============================================
# RUN SERVER
# ============================================
# ============================================
# RUN SERVER
# ============================================

app = app  # This makes 'app' available for gunicorn

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 5000))
    print("\n" + "=" * 80)
    print("🚀 SafeHer+ Backend Server v3.0 (BEST VERSION)")
    print("=" * 80)
    print(f"📡 Mode: {'MOCK (Local Data)' if USE_MOCK_DATA else 'PRODUCTION'}")
    print(f"📂 Base Directory: {BASE_DIR}")
    print(f"🌐 Server URL: http://localhost:{port}")
    print("=" * 80)
    print("Press CTRL+C to stop the server\n")
    
    app.run(debug=False, host='0.0.0.0', port=port)