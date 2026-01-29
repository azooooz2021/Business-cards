from flask import Flask, render_template, request, jsonify, send_file
import sqlite3
from database import init_db, get_db_connection
import os
import json

app = Flask(__name__)
UPLOAD_FOLDER = 'static/uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

# Initialize DB on start
init_db()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/cards', methods=['GET'])
def get_cards():
    conn = get_db_connection()
    cards = conn.execute('SELECT * FROM cards ORDER BY created_at DESC').fetchall()
    conn.close()
    return jsonify([dict(ix) for ix in cards])

@app.route('/api/cards', methods=['POST'])
def add_card():
    data = request.json
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
        INSERT INTO cards (full_name, title, company, phone, email, website, address, image_data, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ''', (
        data.get('full_name'),
        data.get('title'),
        data.get('company'),
        data.get('phone'),
        data.get('email'),
        data.get('website'),
        data.get('address'),
        data.get('image_data'),
        data.get('notes')
    ))
    conn.commit()
    new_id = cursor.lastrowid
    conn.close()
    return jsonify({'id': new_id, 'message': 'Card created successfully'}), 201

@app.route('/api/cards/<int:id>', methods=['DELETE'])
def delete_card(id):
    conn = get_db_connection()
    conn.execute('DELETE FROM cards WHERE id = ?', (id,))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Card deleted'})

@app.route('/api/cards/<int:id>', methods=['PUT'])
def update_card(id):
    data = request.json
    conn = get_db_connection()
    conn.execute('''
        UPDATE cards SET full_name=?, title=?, company=?, phone=?, email=?, website=?, address=?, notes=?
        WHERE id=?
    ''', (
        data.get('full_name'),
        data.get('title'),
        data.get('company'),
        data.get('phone'),
        data.get('email'),
        data.get('website'),
        data.get('address'),
        data.get('notes'),
        id
    ))
    conn.commit()
    conn.close()
    return jsonify({'message': 'Card updated'})

if __name__ == '__main__':
    app.run(debug=True, port=5000)
